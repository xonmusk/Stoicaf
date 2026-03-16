import {
  differenceInWeeks,
  addWeeks,
  addYears,
  format,
  getDaysInMonth,
} from 'date-fns';

export const createSafeDate = (year: number, monthIndex: number, day: number): Date =>
  new Date(Date.UTC(year, monthIndex, day, 12, 0, 0));

export const getTodayUTC = (): Date => {
  const now = new Date();
  return createSafeDate(now.getFullYear(), now.getMonth(), now.getDate());
};

export const getWeeksLived = (birthday: Date): number =>
  Math.max(0, differenceInWeeks(getTodayUTC(), birthday));

export const getTotalWeeks = (expectancy: number): number => expectancy * 52;

export const getWeekDateRange = (birthday: Date, i: number) => ({
  start: addWeeks(birthday, i),
  end: addWeeks(birthday, i + 1),
});

export const getAgeAtWeek = (birthday: Date, i: number) => ({
  years: Math.floor(i / 52),
  weekOfYear: i % 52,
});

export const formatRange = (s: Date, e: Date): string =>
  `${format(s, 'MMM d')} – ${format(e, 'MMM d, yyyy')}`;

export interface Milestone {
  weekIndex: number;
  age: number;
  label: string;
}

export const getMilestones = (birthday: Date, expectancy: number): Milestone[] => {
  const ages = [1, 5, 13, 16, 18, 21, 30, 40, 50, 60, 65, 70, 80, 90, 100];
  const labels: Record<number, string> = {
    1: '🎒 First birthday',
    5: '📚 Started school',
    13: '🎮 Became a teenager',
    16: '🎂 Sweet sixteen',
    18: '🎓 Turned 18',
    21: '🍻 Turned 21',
    30: '⚡ Turned 30',
    40: '🔥 Turned 40',
    50: '👑 Half century',
    60: '🌟 Turned 60',
    65: '🏖️ Retirement age',
    70: '🎉 Turned 70',
    80: '🎉 Turned 80',
    90: '🎉 Turned 90',
    100: '🎉 Turned 100',
  };
  return ages
    .filter((a) => a <= expectancy)
    .map((a) => ({
      weekIndex: differenceInWeeks(addYears(birthday, a), birthday),
      age: a,
      label: labels[a] || `🎉 Turned ${a}`,
    }));
};

export { getDaysInMonth };
