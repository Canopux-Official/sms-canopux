import { useState, useCallback, useEffect } from 'react';
import { useLocalStorage } from './useIndexedDB';
import type { AttendanceFilters, AttendanceUpdate, StudentWithDirtyFlag } from '../types';
import { attendanceApi } from '../services/AttendanceApi';
import { needsStream } from '../utils/DateUtils';

export const useAttendance = () => {
  const [students, setStudents] = useState<StudentWithDirtyFlag[]>([]);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<AttendanceFilters>(() => {
    try {
      const saved = localStorage.getItem('attendanceFilters');
      if (saved) return JSON.parse(saved);
    } catch {
      localStorage.removeItem('attendanceFilters');
    }
    return {
      currentClass: '9',
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear(),
    };
  });
  const [dayHeaders, setDayHeaders] = useState<number[]>([]);
  const [monthName, setMonthName] = useState<string>('');
  const [isCurrentMonth, setIsCurrentMonth] = useState(true);
  const [dirtyCount, setDirtyCount] = useState(0);


  const {
    isInitialized,
    saveStudents,
    getAllStudents,
    updateAttendance,
    getDirtyStudents,
    clearDirtyFlags,
  } = useLocalStorage();

  const fetchAttendance = useCallback(async () => {
    if (!isInitialized) return;

    setLoading(true);
    setError(null);

    try {
      const response = await attendanceApi.getAdminView(
        filters.currentClass,
        filters.streamId,
        filters.month,
        filters.year
      );

      if (response.success) {
        const { students: fetchedStudents, dayHeaders, monthName, isCurrentMonth } =
          response.data;

        const existingStudents = await getAllStudents(filters.month!, filters.year!);
        const hasDirtyData = existingStudents.some(s => s.isDirty);

        if (hasDirtyData) {
          const mergedStudents: any = fetchedStudents.map(apiStudent => {
            const localStudent = existingStudents.find(
              s => s.studentId === apiStudent.studentId
            );

            if (!localStudent?.isDirty) {
              return apiStudent;
            }

            const mergedDays = { ...apiStudent.attendance.days };

            if (localStudent.dirtyDays) {
              localStudent.dirtyDays.forEach(day => {
                mergedDays[day.toString()] = localStudent.attendance.days[day.toString()];
              });
            }

            let present = 0, absent = 0;
            Object.values(mergedDays).forEach(status => {
              if (status === true) present++;
              if (status === false) absent++;
            });

            return {
              ...apiStudent,
              attendance: {
                days: mergedDays,
                stats: { present, absent },
              },
              isDirty: localStudent.isDirty,
              dirtyDays: localStudent.dirtyDays,
            };
          });

          await saveStudents(mergedStudents, filters.month!, filters.year!);
        } else {
          await saveStudents(fetchedStudents, filters.month!, filters.year!);
        }

        const localStudents = await getAllStudents(filters.month!, filters.year!);

        if (hasDirtyData) {
          const dirtyMap = new Map(
            existingStudents
              .filter(s => s.isDirty)
              .map(s => [s.studentId, s])
          );

          const studentsWithFlags = localStudents.map(s => {
            const dirty = dirtyMap.get(s.studentId);
            if (dirty) {
              return {
                ...s,
                isDirty: true,
                dirtyDays: dirty.dirtyDays,
              };
            }
            return s;
          });

          setStudents(studentsWithFlags);
          setDirtyCount(studentsWithFlags.filter(s => s.isDirty).length);
        } else {
          setStudents(localStudents);
          setDirtyCount(0);
        }

        setDayHeaders(dayHeaders);
        setMonthName(monthName);
        setIsCurrentMonth(isCurrentMonth);
      }
    } catch (err) {
      console.error('Fetch attendance error:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch attendance');
    } finally {
      setLoading(false);
    }
  }, [isInitialized, filters, saveStudents, getAllStudents]);

  const updateFilters = useCallback((newFilters: Partial<AttendanceFilters>) => {
    setFilters((prev) => {
      const next = { ...prev, ...newFilters };
      localStorage.setItem('attendanceFilters', JSON.stringify(next));
      return next;
    });
  }, []);

  const toggleAttendance = useCallback(
    async (studentId: string, day: number) => {
      try {
        const student = students.find((s) => s.studentId === studentId);
        if (!student) {
          console.error('Student not found in state');
          return;
        }

        const attendanceDate = new Date(filters.year!, filters.month! - 1, day);
        const enrollmentDate = new Date(student.admissionDate);
        enrollmentDate.setHours(0, 0, 0, 0);
        attendanceDate.setHours(0, 0, 0, 0);

        if (attendanceDate < enrollmentDate) {
          setError(`Cannot mark attendance before enrollment date: ${enrollmentDate.toLocaleDateString()}`);
          return;
        }

        const currentStatus = student.attendance.days[day.toString()];
        let newStatus: boolean | null;

        if (currentStatus === null || currentStatus === undefined) {
          newStatus = true;
        } else if (currentStatus === true) {
          newStatus = false;
        } else {
          newStatus = null;
        }

        await updateAttendance(studentId, day, newStatus, filters.month!, filters.year!);

        const updatedStudents = await getAllStudents(
          filters.month!,
          filters.year!
        );

        setStudents(updatedStudents);

        const dirtyStudents = updatedStudents.filter((s) => s.isDirty);
        setDirtyCount(dirtyStudents.length);
      } catch (err) {
        console.error('Toggle attendance error:', err);
        setError(
          err instanceof Error ? err.message : 'Failed to update attendance'
        );
      }
    },
    [students, filters, updateAttendance, getAllStudents]
  );

  const markAllForDay = useCallback(
    async (day: number, status: boolean) => {
      try {
        const updatePromises = students.map((student) =>
          updateAttendance(student.studentId, day, status, filters.month!, filters.year!)
        );
        await Promise.all(updatePromises);

        const updatedStudents = await getAllStudents(
          filters.month!,
          filters.year!
        );
        setStudents(updatedStudents);

        const dirtyStudents = updatedStudents.filter((s) => s.isDirty);
        setDirtyCount(dirtyStudents.length);
      } catch (err) {
        console.error('Mark all error:', err);
        setError(err instanceof Error ? err.message : 'Failed to mark all');
      }
    },
    [students, filters, updateAttendance, getAllStudents]
  );

  const syncChanges = useCallback(async () => {
    setSyncing(true);
    setError(null);

    try {
      const dirtyStudents = await getDirtyStudents(filters.month!, filters.year!);

      if (dirtyStudents.length === 0) {
        setError('No changes to sync');
        setSyncing(false);
        return;
      }

      const updates: AttendanceUpdate[] = [];

      dirtyStudents.forEach((student) => {
        if (student.dirtyDays && student.dirtyDays.size > 0) {
          student.dirtyDays.forEach((day) => {
            const status = student.attendance.days[day.toString()];

            let statusCode: 'P' | 'A' | '';

            if (status === true) {
              statusCode = 'P';
            } else if (status === false) {
              statusCode = 'A';
            } else {
              statusCode = '';
            }
            updates.push({
              studentId: student.studentId,
              year: filters.year!,
              month: filters.month!,
              day,
              status: statusCode,
            });
          });
        }
      });

      if (updates.length === 0) {
        setError('No valid attendance records to sync (all changes were deletions)');
        setSyncing(false);

        await clearDirtyFlags(filters.month!, filters.year!);

        const updatedStudents = await getAllStudents(filters.month!, filters.year!);
        setStudents(updatedStudents);
        setDirtyCount(0);

        return;
      }

      const response = await attendanceApi.syncAttendance(updates);

      if (response.success) {
        await clearDirtyFlags(filters.month!, filters.year!);

        const keysToDelete = Object.keys(localStorage).filter(
          (key) =>
            key.startsWith('attendance_data_') ||
            key === 'attendanceFilters'
        );
        keysToDelete.forEach((key) => localStorage.removeItem(key));

        await fetchAttendance();

        return response;
      }
    } catch (err) {
      console.error('Sync error:', err);
      await clearDirtyFlags(filters.month!, filters.year!);

      const keysToDelete = Object.keys(localStorage).filter(
        (key) =>
          key.startsWith('attendance_data_')
      );
      keysToDelete.forEach((key) => localStorage.removeItem(key));

      await fetchAttendance();
      setError(err instanceof Error ? err.message : 'Failed to sync changes');
      throw err;
    } finally {
      setSyncing(false);
    }
  }, [filters, getDirtyStudents, clearDirtyFlags, fetchAttendance, getAllStudents]);

  useEffect(() => {
    if (!isInitialized || !filters.currentClass) return;
    if (needsStream(filters.currentClass) && !filters.streamId) {
      setStudents([]);
      setError(null);
      return;
    }
    fetchAttendance();
  }, [isInitialized, filters.currentClass, filters.streamId, filters.month, filters.year]);

  return {
    students,
    loading,
    syncing,
    error,
    filters,
    dayHeaders,
    monthName,
    isCurrentMonth,
    dirtyCount,
    updateFilters,
    toggleAttendance,
    markAllForDay,
    syncChanges,
    refetch: fetchAttendance,
  };
};
