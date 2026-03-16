'use client';

interface TooltipProps {
  visible: boolean;
  x: number;
  y: number;
  content: string;
  isMobile: boolean;
  onClose?: () => void;
}

export default function Tooltip({ visible, x, y, content, isMobile, onClose }: TooltipProps) {
  if (!visible) return null;

  if (isMobile) {
    return (
      <div
        role="tooltip"
        id="week-tooltip"
        aria-live="polite"
        className="fixed bottom-0 left-0 right-0 bg-black text-white px-4 py-3 z-50 text-[11px] leading-snug"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        <div className="flex items-start justify-between gap-3">
          <span className="whitespace-pre-line">{content}</span>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-lg cursor-pointer shrink-0"
            aria-label="Close tooltip"
          >
            ✕
          </button>
        </div>
      </div>
    );
  }

  const flipBelow = y < 60;
  const style: React.CSSProperties = {
    position: 'fixed',
    left: x,
    top: flipBelow ? y + 16 : y - 8,
    transform: flipBelow ? 'translateX(-50%)' : 'translateX(-50%) translateY(-100%)',
    maxWidth: '280px',
  };

  return (
    <div
      role="tooltip"
      id="week-tooltip"
      className="bg-black text-white text-[11px] leading-snug rounded-lg px-3 py-2 shadow-lg pointer-events-none transition-opacity duration-150 z-50 whitespace-pre-line"
      style={style}
    >
      {content}
    </div>
  );
}
