'use client';

import { forwardRef } from 'react';
import { format } from 'date-fns';
import {
  getWeeksLived,
  getTotalWeeks,
  getMilestones,
  Milestone,
} from '@/utils/dateUtils';

interface ExportCardProps {
  birthday: Date;
  lifeExpectancy: number;
}

const ExportCard = forwardRef<HTMLDivElement, ExportCardProps>(
  ({ birthday, lifeExpectancy }, ref) => {
    const weeksLived = getWeeksLived(birthday);
    const totalWeeks = getTotalWeeks(lifeExpectancy);
    const safeWeeksLived = Math.min(weeksLived, totalWeeks);
    const weeksLeft = Math.max(0, totalWeeks - weeksLived);
    const percentLived = ((safeWeeksLived / totalWeeks) * 100).toFixed(1);
    const seasonsLeft = Math.floor(weeksLeft / 13);

    const milestones = getMilestones(birthday, lifeExpectancy);
    const milestoneSet = new Set(milestones.map((m: Milestone) => m.weekIndex));

    return (
      <div
        ref={ref}
        style={{
          position: 'absolute',
          left: '-9999px',
          top: 0,
          width: '960px',
          background: '#FFFFFF',
          padding: '48px',
          fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div
            style={{
              fontSize: '24px',
              fontWeight: 700,
              letterSpacing: '0.08em',
              textTransform: 'uppercase' as const,
            }}
          >
            MY LIFE IN WEEKS
          </div>
          <div style={{ fontSize: '14px', color: '#6B7280', marginTop: '8px' }}>
            Born {format(birthday, 'MMM d, yyyy')} · Life expectancy: {lifeExpectancy} years
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '16px',
            marginBottom: '24px',
          }}
        >
          {[
            { value: safeWeeksLived.toLocaleString(), label: 'WEEKS LIVED' },
            { value: weeksLeft.toLocaleString(), label: 'WEEKS LEFT' },
            { value: `${percentLived}%`, label: 'LIFE LIVED' },
            { value: seasonsLeft.toLocaleString(), label: 'SEASONS LEFT' },
          ].map((stat) => (
            <div key={stat.label} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '28px', fontWeight: 700 }}>{stat.value}</div>
              <div
                style={{
                  fontSize: '10px',
                  letterSpacing: '0.1em',
                  color: '#9CA3AF',
                  marginTop: '4px',
                }}
              >
                {stat.label}
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(52, 7px)',
            gap: '1.5px',
          }}
        >
          {Array.from({ length: totalWeeks }, (_, i) => {
            const isLived = i < safeWeeksLived;
            const isMilestone = milestoneSet.has(i);

            let bg = isLived ? '#000000' : '#E5E5E5';
            let border = 'none';

            if (isMilestone && isLived) {
              bg = '#FFFFFF';
              border = '2px solid #000000';
            } else if (isMilestone && !isLived) {
              bg = '#E5E5E5';
              border = '2px solid #9CA3AF';
            }

            return (
              <div
                key={i}
                style={{
                  width: '7px',
                  height: '7px',
                  background: bg,
                  border,
                  boxSizing: 'border-box',
                }}
              />
            );
          })}
        </div>

        <div
          style={{
            textAlign: 'center',
            fontSize: '12px',
            color: '#9CA3AF',
            marginTop: '24px',
          }}
        >
          lifeinweeks.app
        </div>
      </div>
    );
  }
);

ExportCard.displayName = 'ExportCard';

export default ExportCard;
