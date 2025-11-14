
export interface AgeResultDetails {
  years: number;
  months: number;
  days: number;
  summary: {
    totalMonths: number;
    totalWeeks: number;
    totalDays: number;
    totalHours: number;
    totalMinutes: number;
    totalSeconds: number;
  };
  nextBirthday: {
    months: number;
    days: number;
  };
}

export interface Reminder {
  id: string;
  name: string;
  date: string; // YYYY-MM-DD
}

export interface Duration {
  years: number;
  months: number;
  days: number;
  totalDays: number;
}

export interface WorkDuration {
  workDays: number;
  weekends: number;
  holidays: number;
  totalDays: number;
}
