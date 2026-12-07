import { gradeFromScore } from '../../utils/grading';

const SHORT: Record<string, string> = {
  A: 'STRONG MATCH',
  B: 'GOOD MATCH',
  C: 'FAIR MATCH',
  D: 'WEAK MATCH',
  F: 'LOW MATCH',
};

interface MatchScoreRingProps {
  score: number | null | undefined;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  animate?: boolean;
}

export default function MatchScoreRing({
  score,
  size = 'md',
  className = '',
  animate = true,
}: MatchScoreRingProps) {
  const info = gradeFromScore(score);
  const value = score == null || Number.isNaN(score) ? null : Math.max(0, Math.min(100, score));
  const dim = size === 'lg' ? 108 : size === 'sm' ? 72 : 92;
  const stroke = size === 'sm' ? 6 : 7;
  const radius = (dim - stroke * 2) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = value == null ? 0 : value / 100;
  const offset = circumference * (1 - progress);
  const short = info ? SHORT[info.grade] : 'MATCH';

  return (
    <div
      className={`match-panel match-ring-enter flex flex-col items-center justify-center gap-1.5 px-3 py-3 min-w-[7.5rem] ${animate ? '' : ''} ${className}`}
      style={animate ? undefined : { animation: 'none' }}
    >
      <div className="relative" style={{ width: dim, height: dim }}>
        <svg width={dim} height={dim} viewBox={`0 0 ${dim} ${dim}`} className="block -rotate-90" aria-hidden>
          <circle
            cx={dim / 2}
            cy={dim / 2}
            r={radius}
            fill="none"
            stroke="rgba(244,250,247,0.16)"
            strokeWidth={stroke}
          />
          <circle
            cx={dim / 2}
            cy={dim / 2}
            r={radius}
            fill="none"
            stroke="var(--color-accent)"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 0.45s var(--ease-apple)' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className={`${size === 'sm' ? 'text-[18px]' : 'text-[22px]'} font-semibold tabular-nums tracking-[-0.03em]`}>
            {value == null ? '—' : `${value.toFixed(0)}%`}
          </span>
        </div>
      </div>
      <p className="text-[10px] font-semibold tracking-[0.08em] uppercase text-white/85">{short}</p>
      {info && (
        <p className="text-[11px] text-white/55 tracking-[-0.01em]">{info.grade}</p>
      )}
    </div>
  );
}
