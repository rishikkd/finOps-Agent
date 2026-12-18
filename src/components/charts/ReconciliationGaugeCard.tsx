import { ShieldCheck } from 'lucide-react';
import { formatCurrency, formatPercentage, isValidAmount } from '../../utils/formatters';
import { PillButton, SurfaceCard } from '../ui/Primitives';

interface ReconciliationGaugeCardProps {
  rate: number | null;
  matchedCount: number;
  totalCount: number;
  matchedVolume: number | null;
  currency: string;
  onViewAll?: () => void;
}

export function ReconciliationGaugeCard({
  rate,
  matchedCount,
  totalCount,
  matchedVolume,
  currency,
  onViewAll,
}: ReconciliationGaugeCardProps) {
  const safeRate = isValidAmount(rate) ? Math.min(100, Math.max(0, rate)) : 0;
  // Semi-circle path length for r=64: pi * 64 = 201.06
  const radius = 64;
  const circumference = Math.PI * radius;
  const strokeDashoffset = circumference - (safeRate / 100) * circumference;

  return (
    <SurfaceCard className="flex flex-col justify-between p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-[14px] font-medium tracking-tight text-[#1D1C1A]">
            Reconciliation Health
          </h3>
          <p className="mt-1 text-[20px] font-medium tracking-tight text-[#1D1C1A] tabular-nums">
            {formatPercentage(rate)}
          </p>
          <p className="text-[11px] text-[#76736C]">
            {totalCount > 0 ? `${matchedCount} of ${totalCount} entries matched` : 'No entries'}
          </p>
        </div>
        {onViewAll && <PillButton onClick={onViewAll}>View All</PillButton>}
      </div>

      <div className="relative mt-2 flex flex-col items-center justify-end pt-1">
        <svg
          viewBox="0 0 160 92"
          className="w-full max-w-[196px] overflow-visible"
          role="img"
          aria-label={`Reconciliation rate ${formatPercentage(rate)}`}
        >
          {/* Background track arch */}
          <path
            d="M 16 80 A 64 64 0 0 1 144 80"
            fill="none"
            stroke="#E5E3DC"
            strokeWidth="12"
            strokeLinecap="round"
          />
          {/* Progress arch */}
          {isValidAmount(rate) && (
            <path
              d="M 16 80 A 64 64 0 0 1 144 80"
              fill="none"
              stroke="#2A2926"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-500"
            />
          )}
        </svg>

        <div className=" -mt-11 flex flex-col items-center text-center">
          <p className="text-[16px] font-medium tracking-tight text-[#1D1C1A] tabular-nums">
            {formatCurrency(matchedVolume, currency, { decimals: 0 })}
          </p>
          <p className="text-[10px] text-[#76736C]">Verified Volume</p>
          <ShieldCheck className="mt-1.5 h-3.5 w-3.5 text-[#4F7A5A]" />
        </div>
      </div>
    </SurfaceCard>
  );
}
