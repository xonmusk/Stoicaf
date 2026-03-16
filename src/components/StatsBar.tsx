'use client';

interface StatsBarProps {
  weeksLived: number;
  weeksLeft: number;
  totalWeeks: number;
  percentLived: string;
  seasonsLeft: number;
}

interface StatCardProps {
  value: string;
  label: string;
  progress?: number;
}

function StatCard({ value, label, progress }: StatCardProps) {
  return (
    <div className="text-center">
      <div className="text-3xl font-bold">{value}</div>
      <div className="text-[10px] uppercase tracking-widest text-gray-400 mt-1">
        {label}
      </div>
      {progress !== undefined && (
        <div className="mt-2 mx-auto w-16 h-[3px] bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-black rounded-full"
            style={{ width: `${Math.min(100, progress)}%` }}
          />
        </div>
      )}
    </div>
  );
}

export default function StatsBar({
  weeksLived,
  weeksLeft,
  totalWeeks,
  percentLived,
  seasonsLeft,
}: StatsBarProps) {
  return (
    <div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        <StatCard
          value={weeksLived.toLocaleString()}
          label="Weeks Lived"
        />
        <StatCard
          value={weeksLeft.toLocaleString()}
          label="Weeks Left"
        />
        <StatCard
          value={percentLived}
          label="Life Lived"
          progress={parseFloat(percentLived)}
        />
        <StatCard
          value={seasonsLeft.toLocaleString()}
          label="Seasons Left"
        />
      </div>
      {weeksLeft > 0 && weeksLeft < 52 && (
        <p className="text-sm text-gray-400 italic text-center mt-4">
          Less than a year on the clock. Make it count.
        </p>
      )}
      {weeksLeft === 0 && (
        <p className="text-sm text-gray-400 italic text-center mt-4">
          Every week from here is a bonus.
        </p>
      )}
    </div>
  );
}

export { StatCard };
