'use client';

import React, { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import {
  getWeeksLived,
  getTotalWeeks,
  getMilestones,
  getWeekDateRange,
  getAgeAtWeek,
  formatRange,
  Milestone,
} from '@/utils/dateUtils';
import StatsBar from './StatsBar';
import Tooltip from './Tooltip';
import ExportCard from './ExportCard';
import html2canvas from 'html2canvas';

interface LifeGridProps {
  birthday: Date;
  lifeExpectancy: number;
  onLifeExpectancyChange: (exp: number) => void;
  onStartOver: () => void;
}

const CellGrid = React.memo(function CellGrid({
  totalWeeks,
  weeksLived,
  milestoneMap,
  currentWeekIndex,
  animationDone,
  delays,
}: {
  totalWeeks: number;
  weeksLived: number;
  milestoneMap: Map<number, Milestone>;
  currentWeekIndex: number;
  animationDone: boolean;
  delays: number[];
}) {
  const safeWeeksLived = Math.min(weeksLived, totalWeeks);

  return (
    <div
      className="grid"
      style={{
        gridTemplateColumns: 'repeat(52, var(--square-size))',
        gap: 'var(--grid-gap)',
      }}
    >
      {Array.from({ length: totalWeeks }, (_, i) => {
        const isLived = i < safeWeeksLived;
        const isCurrent = i === currentWeekIndex && currentWeekIndex < totalWeeks;
        const milestone = milestoneMap.get(i);
        const isMilestone = !!milestone;

        let className = '';
        let style: React.CSSProperties = {
          width: 'var(--square-size)',
          height: 'var(--square-size)',
        };

        if (isLived || isCurrent) {
          if (isMilestone) {
            style.background = '#FFFFFF';
            style.border = '2px solid #000000';
            style.boxSizing = 'border-box';
          } else {
            style.background = '#000000';
          }

          if (!animationDone) {
            className = 'cell-animate';
            style.animationDelay = `${delays[i]}ms`;
          } else {
            className = 'cell-animate-done';
            if (isCurrent) {
              className += ' cell-pulse';
            }
          }
        } else {
          if (isMilestone) {
            style.background = '#E5E5E5';
            style.border = '2px solid #9CA3AF';
            style.boxSizing = 'border-box';
          } else {
            style.background = '#E5E5E5';
          }
        }

        return (
          <div
            key={i}
            className={className}
            data-week-index={i}
            style={style}
          />
        );
      })}
    </div>
  );
});

export default function LifeGrid({
  birthday,
  lifeExpectancy,
  onLifeExpectancyChange,
  onStartOver,
}: LifeGridProps) {
  const [animationDone, setAnimationDone] = useState(false);
  const [showAdjust, setShowAdjust] = useState(false);
  const [adjustError, setAdjustError] = useState('');
  const [tooltipState, setTooltipState] = useState({
    visible: false,
    x: 0,
    y: 0,
    content: '',
  });
  const [isMobile, setIsMobile] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [fadeIn, setFadeIn] = useState(false);
  const [canShare, setCanShare] = useState(false);
  const exportRef = useRef<HTMLDivElement>(null);
  const prevExpRef = useRef(lifeExpectancy);

  useEffect(() => {
    setIsMobile(window.innerWidth <= 768);
    const handler = () => setIsMobile(window.innerWidth <= 768);
    window.addEventListener('resize', handler);
    return () => window.removeEventListener('resize', handler);
  }, []);

  useEffect(() => {
    setCanShare(typeof navigator !== 'undefined' && !!navigator.share);
  }, []);

  useEffect(() => {
    requestAnimationFrame(() => setFadeIn(true));
  }, []);

  const weeksLived = useMemo(() => getWeeksLived(birthday), [birthday]);
  const totalWeeks = useMemo(() => getTotalWeeks(lifeExpectancy), [lifeExpectancy]);
  const safeWeeksLived = Math.min(weeksLived, totalWeeks);
  const weeksLeft = Math.max(0, totalWeeks - weeksLived);
  const percentLived = ((safeWeeksLived / totalWeeks) * 100).toFixed(1) + '%';
  const seasonsLeft = Math.floor(weeksLeft / 13);
  const currentWeekIndex = safeWeeksLived;

  const milestones = useMemo(
    () => getMilestones(birthday, lifeExpectancy),
    [birthday, lifeExpectancy]
  );

  const milestoneMap = useMemo(() => {
    const map = new Map<number, Milestone>();
    milestones.forEach((m) => map.set(m.weekIndex, m));
    return map;
  }, [milestones]);

  const delays = useMemo(() => {
    if (safeWeeksLived === 0) return [];
    return Array.from({ length: totalWeeks }, (_, i) => {
      if (i >= safeWeeksLived) return 0;
      return (i / safeWeeksLived) * 1500;
    });
  }, [safeWeeksLived, totalWeeks]);

  useEffect(() => {
    if (!animationDone && safeWeeksLived > 0) {
      const timer = setTimeout(() => setAnimationDone(true), 1700);
      return () => clearTimeout(timer);
    }
    if (safeWeeksLived === 0) {
      setAnimationDone(true);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // On life expectancy change after first render, skip animation
  useEffect(() => {
    if (prevExpRef.current !== lifeExpectancy) {
      setAnimationDone(true);
      prevExpRef.current = lifeExpectancy;
    }
  }, [lifeExpectancy]);

  const ageAtWeek = useCallback(
    (i: number) => getAgeAtWeek(birthday, i),
    [birthday]
  );

  const getTooltipContent = useCallback(
    (weekIndex: number) => {
      const { start, end } = getWeekDateRange(birthday, weekIndex);
      const { years, weekOfYear } = ageAtWeek(weekIndex);
      const dateRange = formatRange(start, end);
      const milestone = milestoneMap.get(weekIndex);

      let content = `Week ${weekIndex.toLocaleString()} · Age ${years}, Week ${weekOfYear}\n${dateRange}`;
      if (milestone) {
        content += `\n${milestone.label}`;
      }
      if (weekIndex === currentWeekIndex && currentWeekIndex < totalWeeks) {
        content += '\n📍 You are here';
      }
      return content;
    },
    [birthday, ageAtWeek, milestoneMap, currentWeekIndex, totalWeeks]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (isMobile) return;
      const target = e.target as HTMLElement;
      const weekIndex = target.dataset.weekIndex;
      if (weekIndex === undefined) {
        setTooltipState((s) => ({ ...s, visible: false }));
        return;
      }
      const idx = parseInt(weekIndex, 10);
      const rect = target.getBoundingClientRect();
      let x = rect.left + rect.width / 2;
      if (x > window.innerWidth - 160) {
        x = window.innerWidth - 160;
      }
      setTooltipState({
        visible: true,
        x,
        y: rect.top,
        content: getTooltipContent(idx),
      });
    },
    [isMobile, getTooltipContent]
  );

  const handleMouseLeave = useCallback(() => {
    if (!isMobile) {
      setTooltipState((s) => ({ ...s, visible: false }));
    }
  }, [isMobile]);

  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (!isMobile) return;
      const touch = e.touches[0];
      const target = document.elementFromPoint(touch.clientX, touch.clientY) as HTMLElement;
      if (!target?.dataset?.weekIndex) return;
      e.preventDefault();
      const idx = parseInt(target.dataset.weekIndex, 10);
      setTooltipState({
        visible: true,
        x: 0,
        y: 0,
        content: getTooltipContent(idx),
      });
    },
    [isMobile, getTooltipContent]
  );

  const closeTooltip = useCallback(() => {
    setTooltipState((s) => ({ ...s, visible: false }));
  }, []);

  // Dismiss mobile tooltip on outside tap
  useEffect(() => {
    if (!isMobile || !tooltipState.visible) return;
    const handler = () => closeTooltip();
    document.addEventListener('touchstart', handler, { once: true });
    return () => document.removeEventListener('touchstart', handler);
  }, [isMobile, tooltipState.visible, closeTooltip]);

  const handleAdjust = (newExp: number) => {
    const currentAge = Math.floor(weeksLived / 52);
    if (newExp <= currentAge) {
      setAdjustError("Can't be less than your current age");
      return;
    }
    setAdjustError('');
    onLifeExpectancyChange(newExp);
  };

  const generateCanvas = async () => {
    const el = exportRef.current!;
    return html2canvas(el, {
      scale: 2,
      backgroundColor: '#FFFFFF',
      useCORS: true,
      logging: false,
      windowWidth: 960,
      windowHeight: el.scrollHeight + 100,
    });
  };

  const handleDownload = async () => {
    setExporting(true);
    try {
      const canvas = await generateCanvas();
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = 'my-life-in-weeks.png';
      a.click();
    } finally {
      setExporting(false);
    }
  };

  const handleShare = async () => {
    setExporting(true);
    try {
      const canvas = await generateCanvas();
      const blob = await new Promise<Blob>((resolve) =>
        canvas.toBlob((b) => resolve(b!), 'image/png')
      );
      const file = new File([blob], 'my-life-in-weeks.png', { type: 'image/png' });

      if (navigator.share && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'My Life in Weeks',
          text: 'Every week of my life, visualized.',
          files: [file],
        });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'my-life-in-weeks.png';
        a.click();
        URL.revokeObjectURL(url);
      }
    } finally {
      setExporting(false);
    }
  };

  // Age labels
  const rows = lifeExpectancy;
  const ageLabels = useMemo(() => {
    const step = isMobile ? 20 : 10;
    const labels: { age: number; row: number }[] = [];
    for (let age = 0; age <= rows; age += step) {
      labels.push({ age, row: age });
    }
    return labels;
  }, [rows, isMobile]);

  return (
    <div
      className="min-h-screen px-4 md:px-6 py-8 md:py-12 transition-opacity duration-300 ease-in"
      style={{ opacity: fadeIn ? 1 : 0 }}
    >
      <div className="max-w-fit mx-auto space-y-8">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <StatsBar
            weeksLived={safeWeeksLived}
            weeksLeft={weeksLeft}
            totalWeeks={totalWeeks}
            percentLived={percentLived}
            seasonsLeft={seasonsLeft}
          />
          <button
            onClick={() => setShowAdjust(!showAdjust)}
            className="text-sm text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Adjust life expectancy"
          >
            Adjust
          </button>
        </div>

        {showAdjust && (
          <div className="space-y-2">
            <div className="flex items-center gap-4">
              <input
                type="range"
                min={50}
                max={100}
                value={lifeExpectancy}
                onChange={(e) => handleAdjust(Number(e.target.value))}
                className="flex-1"
                aria-label="Life expectancy slider"
              />
              <span className="text-sm font-bold w-8 text-right">{lifeExpectancy}</span>
            </div>
            {adjustError && (
              <p className="text-red-500 text-sm">{adjustError}</p>
            )}
          </div>
        )}

        <div
          role="img"
          aria-label={`Life in weeks: ${safeWeeksLived} of ${totalWeeks} weeks lived`}
          className="relative"
        >
          <div className="flex">
            <div
              className="shrink-0 relative"
              style={{ width: 'var(--label-width)' }}
            >
              {ageLabels.map(({ age, row }) => (
                <div
                  key={age}
                  className="absolute right-1 text-[10px] text-gray-400 leading-none"
                  style={{
                    top: `calc(${row} * (var(--square-size) + var(--grid-gap)))`,
                  }}
                >
                  {age}
                </div>
              ))}
            </div>

            <div
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
              onTouchStart={handleTouchStart}
              className={isMobile ? 'pb-20' : ''}
            >
              <CellGrid
                totalWeeks={totalWeeks}
                weeksLived={weeksLived}
                milestoneMap={milestoneMap}
                currentWeekIndex={currentWeekIndex}
                animationDone={animationDone}
                delays={delays}
              />
            </div>
          </div>

          <Tooltip
            visible={tooltipState.visible}
            x={tooltipState.x}
            y={tooltipState.y}
            content={tooltipState.content}
            isMobile={isMobile}
            onClose={closeTooltip}
          />
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={handleDownload}
            disabled={exporting}
            aria-label="Download life grid as image"
            className={`bg-black text-white px-6 py-2.5 text-sm uppercase tracking-widest transition-opacity ${
              exporting ? 'opacity-60 animate-pulse' : 'hover:opacity-80'
            }`}
          >
            {exporting ? 'Preparing...' : 'Download as Image'}
          </button>

          {canShare && (
            <button
              onClick={handleShare}
              disabled={exporting}
              aria-label="Share life grid image"
              className="border border-black text-black px-6 py-2.5 text-sm uppercase tracking-widest hover:bg-black hover:text-white transition-colors disabled:opacity-60"
            >
              Share
            </button>
          )}
        </div>

        <button
          onClick={onStartOver}
          className="text-sm text-gray-400 hover:text-gray-600 underline"
          aria-label="Start over with new birthday"
        >
          Start Over
        </button>

        <ExportCard
          ref={exportRef}
          birthday={birthday}
          lifeExpectancy={lifeExpectancy}
        />
      </div>
    </div>
  );
}
