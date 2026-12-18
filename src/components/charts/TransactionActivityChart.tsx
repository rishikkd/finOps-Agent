import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { MonthlyAggregate } from '../../types/finops';
import { formatCurrency } from '../../utils/formatters';
import { EmptyState, SurfaceCard } from '../ui/Primitives';

interface TransactionActivityChartProps {
  aggregates: MonthlyAggregate[];
  currency: string;
  onViewTransactions?: () => void;
}

export function TransactionActivityChart({
  aggregates,
  currency,
  onViewTransactions,
}: TransactionActivityChartProps) {
  const [focusedIdx, setFocusedIdx] = useState<number | null>(null);

  if (aggregates.length === 0) {
    return (
      <SurfaceCard className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-[14px] font-medium text-[#1D1C1A]">Transaction Activity</h3>
        </div>
        <EmptyState
          title="No activity recorded"
          description="Transaction cadence appears once ledger records are loaded."
        />
      </SurfaceCard>
    );
  }

  const volumes = aggregates.map((m) => m.income + m.expenses);
  const maxVolume = Math.max(...volumes, 1);
  const peakIdx = volumes.reduce((best, val, i, arr) => (val > arr[best]! ? i : best), 0);
  const activeIdx = focusedIdx ?? peakIdx;
  const activeMonth = aggregates[activeIdx]!;
  const activeVolume = volumes[activeIdx]!;

  return (
    <SurfaceCard className="flex flex-col justify-between p-5">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-[14px] font-medium tracking-tight text-[#1D1C1A]">
            Transaction Activity
          </h3>
          <p className="text-[11px] text-[#76736C]">Gross ledger volume</p>
        </div>
        {onViewTransactions && (
          <button
            type="button"
            onClick={onViewTransactions}
            aria-label="View transactions ledger"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E2E0D8] bg-[#FAF9F6] text-[#58554F] transition-colors hover:bg-[#EEEDE8] hover:text-[#1D1C1A]"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="mt-3 text-center">
        <p className="text-[16px] font-medium tracking-tight text-[#1D1C1A] tabular-nums">
          {formatCurrency(activeVolume, currency)}
        </p>
        <p className="text-[10px] text-[#76736C]">
          {activeMonth.label} · {activeMonth.transactionCount} entries
        </p>
      </div>

      <div className="mt-3 flex h-24 items-end justify-between gap-2">
        {aggregates.map((m, idx) => {
          const vol = volumes[idx]!;
          const heightPct = Math.max(18, Math.round((vol / maxVolume) * 100));
          const isHighlighted = idx === activeIdx;

          return (
            <button
              key={m.monthKey}
              type="button"
              onMouseEnter={() => setFocusedIdx(idx)}
              onMouseLeave={() => setFocusedIdx(null)}
              onClick={() => setFocusedIdx(idx)}
              className={`group flex h-full flex-1 flex-col items-center justify-end rounded-lg px-1 pt-2 transition-colors focus:outline-none ${
                isHighlighted ? 'bg-[#EEEDE8]' : 'hover:bg-[#F3F2ED]'
              }`}
              aria-label={`${m.label} volume ${formatCurrency(vol, currency)}`}
            >
              {/* Multi-tick slender lines matching Juice Lab Monthly Activity */}
              <div className="flex h-full w-full items-end justify-center gap-[3px]">
                <span
                  className={`w-[2px] rounded-t-full ${
                    isHighlighted ? 'bg-[#3D3B37]' : 'bg-[#D4D1C7]'
                  }`}
                  style={{ height: `${Math.max(15, heightPct - 16)}%` }}
                />
                <span
                  className={`w-[2px] rounded-t-full ${
                    isHighlighted ? 'bg-[#1D1C1A]' : 'bg-[#BDB9AE]'
                  }`}
                  style={{ height: `${heightPct}%` }}
                />
                <span
                  className={`w-[2px] rounded-t-full ${
                    isHighlighted ? 'bg-[#3D3B37]' : 'bg-[#D4D1C7]'
                  }`}
                  style={{ height: `${Math.max(15, heightPct - 10)}%` }}
                />
              </div>
              <span
                className={`mt-1.5 text-[10px] ${
                  isHighlighted ? 'font-medium text-[#1D1C1A]' : 'text-[#76736C]'
                }`}
              >
                {m.label}
              </span>
            </button>
          );
        })}
      </div>
    </SurfaceCard>
  );
}
