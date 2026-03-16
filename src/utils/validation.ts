import { isAfter, getDaysInMonth } from 'date-fns';
import { createSafeDate, getTodayUTC, getWeeksLived, getTotalWeeks } from './dateUtils';

export const isFutureBirthday = (y: number, m: number, d: number): boolean =>
  isAfter(createSafeDate(y, m, d), getTodayUTC());

export const isOlderThanExpectancy = (birthday: Date, exp: number): boolean =>
  getWeeksLived(birthday) > getTotalWeeks(exp);

export const clampDay = (year: number, monthIndex: number, day: number): number =>
  Math.min(day, getDaysInMonth(new Date(year, monthIndex)));
