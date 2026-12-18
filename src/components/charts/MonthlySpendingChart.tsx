import { useState } from 'react';
import type { MonthlyAggregate } from '../../types/finops';
import { formatCurrency, formatPercentage } from '../../utils/formatters';
import { computePeriodDelta } from '../../utils/calculations';
import { EmptyState, PillButton, SurfaceCard } from '../ui/Primitives';

interface MonthlySpendingChartProps {
  aggregates: MonthlyAggregate[];
  currency: string;
  onViewAll?: () => void;
  title?: string;
  subtitle?: string;
}

export function MonthlySpendingChart({
  aggregates,
  currency,
  onViewAll,
  title = 'Monthly Spending',
  subtitle = 'Expense trajectory',
}: MonthlySpendingChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (aggregates.length === 0) {
    return (
      <SurfaceCard className="p-5">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-medium text-[#1D1C1A]">{title}</h3>
            <p className="text-[11px] text-[#76736C]">{subtitle}</p>
          </div>
          {onViewAll && <PillButton onClick={onViewAll}>View All</PillButton>}
        </div>
        <EmptyState
          title="No monthly spending data"
          description="Add or import expense entries to render the spending curve."
        />
      </SurfaceCard>
    );
  }

  // Generate smooth fine-bar cadence interpolated across monthly aggregates
  const lastTwo = aggregates.slice(-2);
  const delta =
    lastTwo.length === 2
      ? computePeriodDelta(lastTwo[1]!.expenses, lastTwo[0]!.expenses)
      : null;

  const maxExpense = Math.max(...aggregates.map((a) => a.expenses), 1);
  const peakIdx = aggregates.reduce(
    (best, cur, idx, arr) => (cur.expenses > arr[best]!.expenses ? idx : best),
    0
  );

  // Build 24 thin vertical bars across the timeline matching the reference aesthetic
  const bars: Array<{ heightRatio: number; value: number; label: string; isMonthAnchor: boolean }> = [];
  aggregates.forEach((m, idx) => {
    const ratio = m.expenses / maxExpense;
    bars.push({ heightRatio: Math.max(0.14, ratio * 0.72), value: m.expenses, label: `${m.label} (Early)`, isMonthAnchor: false });
    bars.push({ heightRatio: Math.max(0.18, ratio), value: m.expenses, label: m.label, isMonthAnchor: true });
    if (idx < aggregates.length - 1) {
      const nextRatio = aggregates[idx + 1]!.expenses / maxExpense;
      bars.push({
        heightRatio: Math.max(0.14, ((ratio + nextRatio) / 2) * 0.82),
        value: (m.expenses + aggregates[idx + 1]!.expenses) / 2,
        label: `${m.label}–${aggregates[idx + 1]!.label}`,
        isMonthAnchor: false,
      });
    }
  });

  const activeData = hoveredIdx !== null ? aggregates[hoveredIdx] : aggregates[aggregates.length - 1];
  const badgeText = delta !== null ? formatPercentage(delta, { showSign: true }) : 'Active';

  return (
    <SurfaceCard className="flex flex-col justify-between p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="text-[14px] font-medium tracking-tight text-[#1D1C1A]">{title}</h3>
          <p className="text-[11px] text-[#76736C]">
            {activeData
              ? `${activeData.label}: ${formatCurrency(activeData.expenses, currency)}`
              : subtitle}
          </p>
        </div>
        {onViewAll && <PillButton onClick={onViewAll}>View All</PillButton>}
      </div>

      <div className="relative mt-5 h-32 w-full">
        {/* Floating dark pill badge aligned near peak */}
        <div
          className="pointer-events-none absolute top-0 z-10 flex flex-col items-center"
          style={{
            left: `${Math.min(82, Math.max(14, ((peakIdx + 0.5) / aggregates.length) * 100))}%`,
            transform: 'translateX(-50%)',
          }}
        >
          <span className="rounded-full bg-[#1D1C1A] px-2.5 py-0.5 text-[10px] font-medium text-[#FAF9F6] shadow-pill tabular-nums">
            {badgeText}
          </span>
          <span className="h-3 w-px bg-[#1D1C1A]/50" />
        </div>

        {/* Fine vertical bars + polyline */}
        <div className="flex h-full items-end justify-between gap-1 pt-7">
          {bars.map((bar, i) => (
            <div key={`${bar.label}-${i}`} className="flex h-full flex-1 flex-col items-center justify-end">
              <div
                className={`w-[3px] rounded-t-full transition-all duration-200 ${
                  bar.isMonthAnchor ? 'bg-[#3D3B37]' : 'bg-[#D5D2CA]'
                }`}
                style={{ height: `${Math.round(bar.heightRatio * 100)}%` }}
              />
            </div>
          ))}
        </div>

        {/* Interactive hover targets per month */}
        <div className="absolute inset-0 flex items-stretch">
          {aggregates.map((m, idx) => (
            <button
              key={m.monthKey}
              type="button"
              aria-label={`Inspect ${m.label} spending`}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onFocus={() => setHoveredIdx(idx)}
              onBlur={() => setHoveredIdx(null)}
              className="flex-1 cursor-pointer bg-transparent focus:outline-none"
            />
          ))}
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between border-t border-[#ECEAE4] pt-2 text-[10px] text-[#76736C]">
        {aggregates.map((m, idx) => (
          <span
            key={m.monthKey}
            className={
              hoveredIdx === idx ? 'font-medium text-[#1D1C1A]' : ''
            }
          >
            {m.label}
          </span>
        ))}
      </div>
    </SurfaceCard>
  );
}
