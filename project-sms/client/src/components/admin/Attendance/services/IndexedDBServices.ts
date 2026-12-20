import type { StudentWithDirtyFlag } from "../types";


const STORAGE_KEY = 'attendance_data';

interface StorageData {
  students: StudentWithDirtyFlag[];
  month: number;
  year: number;
}

class LocalStorageService {
  async initDB(): Promise<void> {
    return Promise.resolve();
  }

  private getStorageKey(month: number, year: number): string {
    return `${STORAGE_KEY}_${year}_${month}`;
  }

  private getData(month: number, year: number): StorageData | null {
    try {
      const key = this.getStorageKey(month, year);
      const data = localStorage.getItem(key);

      if (!data) {
        return null;
      }

      const parsed = JSON.parse(data) as StorageData;

      parsed.students = parsed.students.map(s => ({
        ...s,
        dirtyDays: Array.isArray(s.dirtyDays)
          ? new Set(s.dirtyDays)
          : new Set<number>(),
      }));

      return parsed;
    } catch (error) {
      console.error('Error reading from localStorage:', error);
      return null;
    }
  }

  private setData(data: StorageData): void {
    try {
      const key = this.getStorageKey(data.month, data.year);

      const dataToStore = {
        ...data,
        students: data.students.map(s => ({
          ...s,
          dirtyDays: s.dirtyDays ? Array.from(s.dirtyDays) : [],
        })),
      };

      localStorage.setItem(key, JSON.stringify(dataToStore));
    } catch (error) {
      console.error('Error writing to localStorage:', error);
      throw error;
    }
  }

  async saveStudents(students: StudentWithDirtyFlag[], month: number, year: number): Promise<void> {
    const existing = this.getData(month, year);
    const existingMap = new Map(existing?.students.map(s => [s.studentId, s]) ?? []);

    const studentsToSave = students.map(s => {
      const existingStudent = existingMap.get(s.studentId);
      if (existingStudent?.isDirty) {
        return existingStudent;
      }
      return {
        ...s,
        isDirty: false,
        dirtyDays: new Set<number>(),
      };
    });

    this.setData({ students: studentsToSave, month, year });
  }

  async getStudent(studentId: string, month: number, year: number): Promise<StudentWithDirtyFlag | null> {
    const data = this.getData(month, year);

    if (!data) {
      return Promise.resolve(null);
    }

    const student = data.students.find(s => s.studentId === studentId);
    return Promise.resolve(student || null);
  }

  async getAllStudents(month: number, year: number): Promise<StudentWithDirtyFlag[]> {
    const data = this.getData(month, year);
    return Promise.resolve(data ? data.students : []);
  }

  async updateStudentAttendance(
    studentId: string,
    day: number,
    status: boolean | null,
    month: number,
    year: number
  ): Promise<void> {
    try {
      const data = this.getData(month, year);

      if (!data) {
        console.error(`No data found for ${month}/${year}`);
        return Promise.reject(new Error(`No data found for ${month}/${year}`));
      }

      const studentIndex = data.students.findIndex(s => s.studentId === studentId);

      if (studentIndex === -1) {
        console.error(`Student ${studentId} not found`);
        return Promise.reject(new Error('Student not found'));
      }

      const student = data.students[studentIndex];

      console.log(`Before update:`, {
        studentId: student.studentId,
        day,
        oldStatus: student.attendance.days[day.toString()],
        newStatus: status,
        isDirty: student.isDirty,
        dirtyDays: Array.from(student.dirtyDays || [])
      });

      student.attendance.days[day.toString()] = status;

      student.isDirty = true;
      if (!student.dirtyDays) {
        student.dirtyDays = new Set<number>();
      }
      student.dirtyDays.add(day);

      let presentCount = 0;
      let absentCount = 0;

      Object.values(student.attendance.days).forEach((dayStatus) => {
        if (dayStatus === true) presentCount++;
        if (dayStatus === false) absentCount++;
      });

      student.attendance.stats = {
        present: presentCount,
        absent: absentCount,
      };

      console.log(`After update:`, {
        studentId: student.studentId,
        day,
        status: student.attendance.days[day.toString()],
        isDirty: student.isDirty,
        dirtyDays: Array.from(student.dirtyDays),
        stats: student.attendance.stats
      });

      this.setData(data);

      return Promise.resolve();
    } catch (error) {
      console.error('Update attendance error:', error);
      return Promise.reject(error);
    }
  }

  async getDirtyStudents(month: number, year: number): Promise<StudentWithDirtyFlag[]> {
    const data = this.getData(month, year);

    if (!data) {
      return Promise.resolve([]);
    }

    const dirtyStudents = data.students.filter(s => s.isDirty);

    return Promise.resolve(dirtyStudents);
  }

  async clearDirtyFlags(month: number, year: number): Promise<void> {
    const data = this.getData(month, year);

    if (!data) {
      return Promise.resolve();
    }

    data.students = data.students.map(s => ({
      ...s,
      isDirty: false,
      dirtyDays: new Set<number>(),
    }));

    this.setData(data);

    return Promise.resolve();
  }

  async clearByMonthYear(month: number, year: number): Promise<void> {
    const key = this.getStorageKey(month, year);
    localStorage.removeItem(key);
    return Promise.resolve();
  }

  async clearAll(): Promise<void> {
    const keysToRemove: string[] = [];

    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(STORAGE_KEY)) {
        keysToRemove.push(key);
      }
    }

    keysToRemove.forEach(key => localStorage.removeItem(key));

    return Promise.resolve();
  }
}

export const localStorageService = new LocalStorageService();
