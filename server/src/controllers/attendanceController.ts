import { Response } from 'express';
import mongoose from 'mongoose';
import { AuthRequest } from '../middlewares/verifyAuth';
import Student from '../models/Student';
import Attendance from '../models/Attendance';

export const getAdminAttendanceView = async (req: AuthRequest, res: Response) => {
  try {
    const {
      currentClass,
      streamId,
      month,
      year
    } = req.query;

    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();
    const currentDay = now.getDate();

    const selectedMonth = month ? parseInt(month as string) : currentMonth;
    const selectedYear = year ? parseInt(year as string) : currentYear;

    if (selectedMonth < 1 || selectedMonth > 12) {
      return res.status(400).json({
        success: false,
        message: 'Month must be between 1 and 12'
      });
    }

    if (selectedYear < 2000 || selectedYear > 2100) {
      return res.status(400).json({
        success: false,
        message: 'Invalid year'
      });
    }

    const isCurrentMonth = selectedMonth === currentMonth && selectedYear === currentYear;

    const lastDayOfMonth = new Date(selectedYear, selectedMonth, 0).getDate();
    const lastDayToShow = isCurrentMonth ? currentDay : lastDayOfMonth;

    const studentFilter: any = {
      isActive: true,
      organizationId: new mongoose.Types.ObjectId(req.user?.organizationId),
      admissionDate: { $lte: new Date(selectedYear, selectedMonth - 1, lastDayToShow, 23, 59, 59, 999) }
    };


    if (!currentClass) {
      return res.status(400).json({
        success: false,
        message: 'currentClass is required'
      });
    }
    studentFilter.currentClass = currentClass;

    if (['9', '10'].includes(currentClass as string)) {
      studentFilter.stream = { $in: [null, undefined] };

      if (streamId) {
        return res.status(400).json({
          success: false,
          message: 'Stream filter is not applicable for class 9 and 10'
        });
      }
    } else if (['11', '12', 'dropper-1', 'dropper-2'].includes(currentClass as string)) {
      if (!streamId) {
        return res.status(400).json({
          success: false,
          message: 'Stream is required for class 11, 12, and droppers'
        });
      }
      studentFilter.stream = new mongoose.Types.ObjectId(streamId as string);
    }

    const result = await Student.aggregate([
      {
        $match: studentFilter
      },

      {
        $lookup: {
          from: 'attendances',
          let: { studentId: '$_id' },
          pipeline: [
            {
              $match: {
                organizationId: studentFilter.organizationId,
                year: selectedYear,
                month: selectedMonth,
                $expr: { $eq: ['$studentId', '$$studentId'] }
              }
            }
          ],
          as: 'attendanceRecord'
        }
      },

      {
        $unwind: {
          path: '$attendanceRecord',
          preserveNullAndEmptyArrays: true
        }
      },

      {
        $lookup: {
          from: 'streams',
          localField: 'stream',
          foreignField: '_id',
          as: 'streamInfo'
        }
      },

      {
        $lookup: {
          from: 'targetexams',
          localField: 'targetExams',
          foreignField: '_id',
          as: 'targetExamInfo'
        }
      },

      {
        $lookup: {
          from: 'subjects',
          localField: 'enrolledSubjects',
          foreignField: '_id',
          as: 'subjectInfo'
        }
      },

      {
        $project: {
          studentId: '$_id',
          name: 1,
          phoneNumber: 1,
          email: 1,
          currentClass: 1,
          academicSession: 1,
          admissionDate: 1,
          stream: {
            $cond: {
              if: { $gt: [{ $size: '$streamInfo' }, 0] },
              then: { $arrayElemAt: ['$streamInfo.name', 0] },
              else: null
            }
          },
          streamId: '$stream',
          targetExams: {
            $map: {
              input: '$targetExamInfo',
              as: 'exam',
              in: {
                id: '$$exam._id',
                name: '$$exam.name'
              }
            }
          },
          subjects: {
            $map: {
              input: '$subjectInfo',
              as: 'subject',
              in: {
                id: '$$subject._id',
                name: '$$subject.name'
              }
            }
          },
          attendance: {
            $cond: {
              if: { $ifNull: ['$attendanceRecord', false] },
              then: {
                days: {
                  $objectToArray: '$attendanceRecord.days'
                },
                stats: '$attendanceRecord.stats',
                attendanceId: '$attendanceRecord._id'
              },
              else: {
                days: [],
                stats: { present: 0, absent: 0 },
                attendanceId: null
              }
            }
          }
        }
      },

      {
        $sort: { name: 1 }
      }
    ]);

    const processedResult = result.map(student => {
      const daysMap: { [key: string]: boolean | null } = {};

      for (let day = 1; day <= lastDayToShow; day++) {
        daysMap[day.toString()] = null;
      }

      if (student.attendance.days && student.attendance.days.length > 0) {
        student.attendance.days.forEach((dayObj: any) => {
          const dayNum = parseInt(dayObj.k);
          const isPresent = dayObj.v;

          if (dayNum >= 1 && dayNum <= lastDayToShow) {
            daysMap[dayNum.toString()] = isPresent;
          }
        });
      }

      let presentCount = 0;
      let absentCount = 0;

      Object.values(daysMap).forEach(status => {
        if (status === true) presentCount++;
        if (status === false) absentCount++;
      });

      return {
        ...student,
        attendance: {
          days: daysMap,
          stats: {
            present: presentCount,
            absent: absentCount
          },
          attendanceId: student.attendance.attendanceId
        }
      };
    });

    const summary = {
      totalStudents: processedResult.length,
      studentsWithRecords: processedResult.filter(s => s.attendance.attendanceId).length,
      studentsWithoutRecords: processedResult.filter(s => !s.attendance.attendanceId).length,
      totalPresent: processedResult.reduce((sum, s) => sum + (s.attendance.stats.present || 0), 0),
      totalAbsent: processedResult.reduce((sum, s) => sum + (s.attendance.stats.absent || 0), 0),
      totalDaysTracked: lastDayToShow,
      averageAttendancePercentage: processedResult.length > 0
        ? ((processedResult.reduce((sum, s) => {
          const total = s.attendance.stats.present + s.attendance.stats.absent;
          return sum + (total > 0 ? (s.attendance.stats.present / total) * 100 : 0);
        }, 0) / processedResult.length).toFixed(2))
        : 0
    };

    const dayHeaders = Array.from({ length: lastDayToShow }, (_, i) => i + 1);

    return res.status(200).json({
      success: true,
      message: 'Attendance records fetched successfully',
      data: {
        month: selectedMonth,
        year: selectedYear,
        monthName: new Date(selectedYear, selectedMonth - 1).toLocaleString('default', { month: 'long' }),
        isCurrentMonth,
        dayHeaders,
        lastDayToShow,
        lastDayOfMonth,
        students: processedResult,
        summary,
        filters: {
          currentClass: currentClass,
          streamId: streamId || null
        }
      }
    });

  } catch (error: any) {
    console.error('Error fetching admin attendance view:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch attendance records',
      error: error.message
    });
  }
};



interface AttendanceUpdate {
  studentId: string;
  year: number;
  month: number;
  day: number;
  status: 'P' | 'A' | "";
}

interface BulkSyncRequest {
  updates: AttendanceUpdate[];
}

const toObjectId = (id: string | mongoose.Types.ObjectId): mongoose.Types.ObjectId => {
  if (id instanceof mongoose.Types.ObjectId) {
    return id;
  }
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error(`Invalid ObjectId: ${id}`);
  }
  return new mongoose.Types.ObjectId(id);
};

export const bulkSyncAttendance = async (req: AuthRequest, res: Response) => {
  const organizationId = req.user?.organizationId;
  try {
    const { updates }: BulkSyncRequest = req.body;

    if (!updates || !Array.isArray(updates) || updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Updates array is required and must not be empty'
      });
    }

    for (const update of updates) {
      if (!update.studentId || !update.year || !update.month || !update.day) {
        return res.status(400).json({
          success: false,
          message: 'Each update must have studentId, year, month, day'
        });
      }

      if (!mongoose.Types.ObjectId.isValid(update.studentId)) {
        return res.status(400).json({
          success: false,
          message: `Invalid studentId format: ${update.studentId}`
        });
      }

      if (!['P', 'A', ""].includes(update.status)) {
        return res.status(400).json({
          success: false,
          message: 'Status must be either "P" (Present) or "A" (Absent) or empty string (default)'
        });
      }

      if (update.month < 1 || update.month > 12) {
        return res.status(400).json({
          success: false,
          message: 'Month must be between 1 and 12'
        });
      }

      if (update.day < 1 || update.day > 31) {
        return res.status(400).json({
          success: false,
          message: 'Day must be between 1 and 31'
        });
      }
    }

    const studentIds = [...new Set(updates.map(u => u.studentId))];
    const studentObjectIds = studentIds.map(id => toObjectId(id));

    const students = await Student.find({
      _id: { $in: studentObjectIds },
      isActive: true,
      organizationId
    });

    const studentMap = new Map(
      students.map(s => [s._id.toString(), s])
    );

    const ghostAttendanceErrors: string[] = [];
    const validUpdates: AttendanceUpdate[] = [];

    for (const update of updates) {
      const student = studentMap.get(update.studentId);

      if (!student) {
        ghostAttendanceErrors.push(
          `Student ${update.studentId} not found or inactive`
        );
        continue;
      }

      const attendanceDate = new Date(update.year, update.month - 1, update.day);
      const enrollmentDate = new Date(student.admissionDate);
      enrollmentDate.setHours(0, 0, 0, 0);

      if (attendanceDate < enrollmentDate) {
        ghostAttendanceErrors.push(
          `Cannot mark attendance for ${student.name} on ${update.day}/${update.month}/${update.year} - Student enrolled on ${enrollmentDate.toLocaleDateString()}`
        );
        continue;
      }

      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (attendanceDate > today) {
        ghostAttendanceErrors.push(
          `Cannot mark attendance for ${student.name} on ${update.day}/${update.month}/${update.year} - Date is in the future`
        );
        continue;
      }

      validUpdates.push(update);
    }

    if (ghostAttendanceErrors.length > 0 && validUpdates.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'All updates failed validation',
        errors: ghostAttendanceErrors
      });
    }

    const groupedUpdates = new Map<string, AttendanceUpdate[]>();

    for (const update of validUpdates) {
      const key = `${update.studentId}_${update.year}_${update.month}`;
      if (!groupedUpdates.has(key)) {
        groupedUpdates.set(key, []);
      }
      groupedUpdates.get(key)!.push(update);
    }

    const bulkOps: any[] = [];
    const affectedRecords = new Map<string, any>();

    for (const [key, monthUpdates] of groupedUpdates.entries()) {
      const [studentId, year, month] = key.split('_');

      const daysUpdate: any = {};
      for (const update of monthUpdates) {
        if (update.status == "") {
          daysUpdate[`days.${update.day}`] = null;
        }
        else {
          daysUpdate[`days.${update.day}`] = update.status === 'P';
        }

      }

      bulkOps.push({
        updateOne: {
          filter: {
            studentId: toObjectId(studentId),
            year: parseInt(year),
            month: parseInt(month),
            organizationId
          },
          update: {
            $set: daysUpdate,
            $setOnInsert: {
              studentId: toObjectId(studentId),
              year: parseInt(year),
              month: parseInt(month),
              organizationId,
              stats: {
                present: 0,
                absent: 0
              }
            }
          },
          upsert: true
        }
      });

      affectedRecords.set(key, {
        studentId: toObjectId(studentId),
        year: parseInt(year),
        month: parseInt(month)
      });
    }

    let bulkWriteResult;
    if (bulkOps.length > 0) {
      bulkWriteResult = await Attendance.bulkWrite(bulkOps);
    }

    const statsUpdates: any[] = [];

    const records = affectedRecords.size === 0 ? [] : await Attendance.find({
      organizationId,
      $or: Array.from(affectedRecords.values())
    });

    for (const attendanceRecord of records) {
      const record = attendanceRecord;

      if (attendanceRecord) {
        let presentCount = 0;
        let absentCount = 0;

        const daysMap = attendanceRecord.days as Map<string, boolean>;

        if (daysMap && daysMap instanceof Map) {
          for (const [day, isPresent] of daysMap.entries()) {
            if (isPresent === true) {
              presentCount++;
            } else if (isPresent === false) {
              absentCount++;
            }
          }
        } else if (daysMap && typeof daysMap === 'object') {
          Object.values(daysMap).forEach(isPresent => {
            if (isPresent === true) {
              presentCount++;
            } else if (isPresent === false) {
              absentCount++;
            }
          });
        }

        statsUpdates.push({
          updateOne: {
            filter: {
              studentId: record.studentId,
              year: record.year,
              month: record.month,
              organizationId
            },
            update: {
              $set: {
                'stats.present': presentCount,
                'stats.absent': absentCount
              }
            }
          }
        });
      }
    }

    if (statsUpdates.length > 0) {
      await Attendance.bulkWrite(statsUpdates);
    }

    const updatedRecords = affectedRecords.size === 0 ? [] : await Attendance.find({
      organizationId,
      $or: Array.from(affectedRecords.values()).map(r => ({
        studentId: r.studentId,
        year: r.year,
        month: r.month
      }))
    }).populate('studentId', 'name phoneNumber email currentClass');

    const response = {
      success: true,
      message: 'Attendance synced successfully',
      data: {
        totalUpdates: updates.length,
        validUpdates: validUpdates.length,
        failedUpdates: ghostAttendanceErrors.length,
        recordsModified: bulkWriteResult ? bulkWriteResult.modifiedCount : 0,
        recordsCreated: bulkWriteResult ? bulkWriteResult.upsertedCount : 0,
        updatedRecords: updatedRecords.map(record => ({
          studentId: record.studentId,
          studentName: (record.studentId as any).name,
          year: record.year,
          month: record.month,
          stats: record.stats
        }))
      },
      warnings: ghostAttendanceErrors.length > 0 ? ghostAttendanceErrors : undefined
    };

    return res.status(200).json(response);

  } catch (error: any) {
    console.error('Error syncing attendance:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to sync attendance',
      error: error.message
    });
  }
};
