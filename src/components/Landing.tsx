'use client';

import { useState, useCallback } from 'react';
import { getDaysInMonth } from 'date-fns';
import { createSafeDate, getTodayUTC } from '@/utils/dateUtils';
import { isFutureBirthday, isOlderThanExpectancy, clampDay } from '@/utils/validation';

interface LandingProps {
  onStart: (birthday: Date, lifeExpectancy: number) => void;
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export default function Landing({ onStart }: LandingProps) {
  const today = getTodayUTC();
  const currentYear = today.getUTCFullYear();

  const [month, setMonth] = useState<number | null>(null);
  const [day, setDay] = useState<number | null>(null);
  const [year, setYear] = useState<number | null>(null);
  const [lifeExpectancy, setLifeExpectancy] = useState(80);

  const effectiveMonth = month ?? 0;
  const effectiveYear = year ?? currentYear;
  const maxDays = getDaysInMonth(new Date(effectiveYear, effectiveMonth));

  const allSelected = month !== null && day !== null && year !== null;

  const isFuture = allSelected && isFutureBirthday(year!, month!, day!);
  const birthday = allSelected ? createSafeDate(year!, month!, day!) : null;
  const olderThanExp = birthday ? isOlderThanExpectancy(birthday, lifeExpectancy) : false;

  const canSubmit = allSelected && !isFuture && !olderThanExp;

  const handleMonthChange = useCallback(
    (newMonth: number) => {
      setMonth(newMonth);
      if (day !== null) {
        setDay(clampDay(effectiveYear, newMonth, day));
      }
    },
    [day, effectiveYear]
  );

  const handleYearChange = useCallback(
    (newYear: number) => {
      setYear(newYear);
      if (day !== null) {
        setDay(clampDay(newYear, effectiveMonth, day));
      }
    },
    [day, effectiveMonth]
  );

  const handleSubmit = () => {
    if (canSubmit && birthday) {
      onStart(birthday, lifeExpectancy);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-[480px] space-y-8">
        <div className="text-center space-y-3">
          <h1
            className="text-2xl font-[800] uppercase"
            style={{ letterSpacing: '0.08em' }}
          >
            Your Life in Weeks
          </h1>
          <p className="font-light text-gray-500 text-sm leading-relaxed">
            Each square is one week. This is how many you&apos;ve lived — and how
            many you might have left.
          </p>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="month-select"
                className="block text-[10px] uppercase tracking-widest text-gray-400 mb-1"
              >
                Month
              </label>
              <select
                id="month-select"
                value={month ?? ''}
                onChange={(e) => handleMonthChange(Number(e.target.value))}
                className="w-full border border-gray-300 rounded-md px-3 py-2.5 text-sm bg-white"
              >
                <option value="" disabled>
                  Month
                </option>
                {MONTHS.map((m, i) => (
                  <option key={m} value={i}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="day-select"
                className="block text-[10px] uppercase tracking-widest text-gray-400 mb-1"
              >
                Day
              </label>
              <select
                id="day-select"
                value={day ?? ''}
                onChange={(e) => setDay(Number(e.target.value))}
                className="w-full border border-gray-300 rounded-md px-3 py-2.5 text-sm bg-white"
              >
                <option value="" disabled>
                  Day
                </option>
                {Array.from({ length: maxDays }, (_, i) => i + 1).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="year-select"
                className="block text-[10px] uppercase tracking-widest text-gray-400 mb-1"
              >
                Year
              </label>
              <select
                id="year-select"
                value={year ?? ''}
                onChange={(e) => handleYearChange(Number(e.target.value))}
                className="w-full border border-gray-300 rounded-md px-3 py-2.5 text-sm bg-white"
              >
                <option value="" disabled>
                  Year
                </option>
                {Array.from({ length: currentYear - 1924 + 1 }, (_, i) => currentYear - i).map(
                  (y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  )
                )}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="expectancy-slider"
              className="block text-[10px] uppercase tracking-widest text-gray-400"
            >
              Life Expectancy
            </label>
            <div className="flex items-center gap-4">
              <input
                id="expectancy-slider"
                type="range"
                min={50}
                max={100}
                value={lifeExpectancy}
                onChange={(e) => setLifeExpectancy(Number(e.target.value))}
                className="flex-1"
              />
              <span className="text-sm font-bold w-8 text-right">{lifeExpectancy}</span>
            </div>
          </div>
        </div>

        {isFuture && (
          <p className="text-red-500 text-sm text-center">
            You can&apos;t be born in the future (yet)
          </p>
        )}
        {olderThanExp && !isFuture && (
          <p className="text-red-500 text-sm text-center">
            You&apos;ve outlived your prediction! Drag the slider up.
          </p>
        )}

        <button
          onClick={handleSubmit}
          disabled={!canSubmit}
          aria-label="See My Life grid visualization"
          className="w-full bg-black text-white px-8 py-3 text-sm uppercase tracking-widest hover:scale-[1.02] transition-transform disabled:opacity-40 disabled:cursor-not-allowed"
        >
          See My Life
        </button>
      </div>
    </div>
  );
}
