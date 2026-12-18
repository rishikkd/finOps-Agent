import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import type { MonthlyAggregate } from '../../types/finops';
import { formatCurrency } from '../../utils/formatters';
import { EmptyState, SurfaceCard } from '../ui/Primitives';

interface IncomeExpenseChartProps {
  aggregates: MonthlyAggregate[];
  currency: string;
  onExplore?: () => void;
}

export function IncomeExpenseChart({
  aggregates,
  currency,
  onExplore,
}: IncomeExpenseChartProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  if (aggregates.length === 0) {
    return (
      <SurfaceCard className="p-5">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-[14px] font-medium text-[#1D1C1A]">Income vs Expenses</h3>
            <p className="text-[11px] text-[#76736C]">Net ledger flow</p>
          </div>
        </div>
        <EmptyState
          title="No cashflow periods"
          description="Income and expense comparison appears once transactions are recorded."
        />
      </SurfaceCard>
    );
  }

  const recent = aggregates.slice(-5);
  const maxVal = Math.max(
    ...recent.flatMap((m) => [m.income, m.expenses]),
    1
  );
  const active =
    selectedIdx !== null && recent[selectedIdx]
      ? recent[selectedIdx]!
      : recent[recent.length - 1]!;

  const marginRatio =
    active.income > 0 ? Math.round((active.net / active.income) * 100) : 0;

  return (
    <SurfaceCard className="flex flex-col justify-between p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-[14px] font-medium tracking-tight text-[#1D1C1A]">
            Income vs Expenses
          </h3>
          <p className="text-[11px] text-[#76736C]">
            {active.label} net flow
          </p>
        </div>
        {onExplore && (
          <button
            type="button"
            onClick={onExplore}
            aria-label="Open full analytics"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-[#E2E0D8] bg-[#FAF9F6] text-[#58554F] transition-colors hover:bg-[#EEEDE8] hover:text-[#1D1C1A]"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Column comparison with hatched expense columns and charcoal income columns */}
      <div className="mt-4 flex h-24 items-end justify-between gap-2.5">
        {recent.map((m, idx) => {
          const incomeH = Math.max(10, Math.round((m.income / maxVal) * 100));
          const expenseH = Math.max(10, Math.round((m.expenses / maxVal) * 100));
          const isLast = idx === recent.length - 1;
          const isSelected = selectedIdx === idx;

          return (
            <button
              key={m.monthKey}
              type="button"
              onMouseEnter={() => setSelectedIdx(idx)}
              onMouseLeave={() => setSelectedIdx(null)}
              onClick={() => setSelectedIdx(idx === selectedIdx ? null : idx)}
              className="group relative flex h-full flex-1 flex-col items-center justify-end focus:outline-none"
              aria-label={`${m.label}: Income ${formatCurrency(m.income, currency)}, Expenses ${formatCurrency(m.expenses, currency)}`}
            >
              {(isSelected || (selectedIdx === null && isLast)) && (
                <span className="mb-1 rounded-full bg-[#1D1C1A] px-2 py-0.5 text-[9px] font-medium text-[#FAF9F6] tabular-nums">
                  {marginRatio}%
                </span>
              )}
              <div className="flex h-16 w-full items-end justify-center gap-1">
                <div
                  className="w-2.5 rounded-t-sm bg-[#2A2926] transition-all group-hover:bg-[#1D1C1A]"
                  style={{ height: `${incomeH}%` }}
                  title={`Income: ${formatCurrency(m.income, currency)}`}
                />
                <div
                  className="w-2.5 rounded-t-sm border border-[#C9C6BC] bg-[#E5E3DC] transition-all group-hover:bg-[#D5D2CA]"
                  style={{
                    height: `${expenseH}%`,
                    backgroundImage:
                      'repeating-linear-gradient(135deg, transparent, transparent 2px, rgba(61,59,55,0.14) 2px, rgba(61,59,55,0.14) 3px)',
                  }}
                  title={`Expenses: ${formatCurrency(m.expenses, currency)}`}
                />
              </div>
              <span className="mt-1.5 text-[10px] text-[#76736C]">{m.label}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-baseline justify-between border-t border-[#ECEAE4] pt-2.5">
        <div>
          <span className="text-[17px] font-medium tracking-tight text-[#1D1C1A] tabular-nums">
            {formatCurrency(active.net, currency, { showPositiveSign: true })}
          </span>
          <span className="ml-2 text-[11px] font-medium text-[#4F7A5A]">
            {active.income >= active.expenses ? 'Net surplus' : 'Net deficit'}
          </span>
        </div>
        <div className="flex items-center gap-2.5 text-[10px] text-[#76736C]">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm bg-[#2A2926]" /> In
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm bg-[#DCDAD3]" /> Out
          </span>
        </div>
      </div>
    </SurfaceCard>
  );
}
