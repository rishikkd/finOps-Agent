import { useState } from 'react';
import type { CategoryBreakdownItem } from '../../types/finops';
import { formatCurrency, formatPercentage } from '../../utils/formatters';
import { EmptyState, SurfaceCard } from '../ui/Primitives';

interface SpendingCategoriesCardProps {
  categories: CategoryBreakdownItem[];
  currency: string;
  monthFilter: string;
  availableMonths: Array<{ key: string; label: string }>;
  onMonthChange: (month: string) => void;
}

const SEGMENT_STYLES = [
  {
    bg: '#DCDAD3',
    pattern:
      'repeating-linear-gradient(90deg, #DCDAD3, #DCDAD3 3px, #CECBC2 3px, #CECBC2 4px)',
  },
  {
    bg: '#E8DFCA',
    pattern:
      'repeating-linear-gradient(90deg, #E8DFCA, #E8DFCA 3px, #DDD1B7 3px, #DDD1B7 4px)',
  },
  {
    bg: '#D0D6C6',
    pattern:
      'repeating-linear-gradient(90deg, #D0D6C6, #D0D6C6 3px, #C1C9B4 3px, #C1C9B4 4px)',
  },
  {
    bg: '#EAE8E2',
    pattern:
      'repeating-linear-gradient(90deg, #EAE8E2, #EAE8E2 3px, #DFDDD5 3px, #DFDDD5 4px)',
  },
  {
    bg: '#CFCBC2',
    pattern: '#CFCBC2',
  },
];

export function SpendingCategoriesCard({
  categories,
  currency,
  monthFilter,
  availableMonths,
  onMonthChange,
}: SpendingCategoriesCardProps) {
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const topCategories = categories.slice(0, 4);
  const dominant =
    (activeCategory
      ? topCategories.find((c) => c.category === activeCategory)
      : topCategories[0]) ?? topCategories[0];

  return (
    <SurfaceCard className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[14px] font-medium tracking-tight text-[#1D1C1A]">
          Spending Categories
        </h3>
        <select
          aria-label="Filter spending categories by month"
          value={monthFilter}
          onChange={(e) => onMonthChange(e.target.value)}
          className="rounded-full border border-[#E2E0D8] bg-[#FAF9F6] px-3 py-1 text-[11px] font-medium text-[#3D3B37] focus:border-[#2A2926] focus:outline-none"
        >
          <option value="all">All Months</option>
          {availableMonths.map((m) => (
            <option key={m.key} value={m.key}>
              {m.label}
            </option>
          ))}
        </select>
      </div>

      {topCategories.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="No categorized expenses"
            description="No expense transactions match the selected period."
          />
        </div>
      ) : (
        <>
          {/* Clean typographic summary grid matching Juice Lab */}
          <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
            <div className="grid flex-1 grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
              {topCategories.map((item) => {
                const isSelected = dominant?.category === item.category;
                return (
                  <button
                    key={item.category}
                    type="button"
                    onClick={() =>
                      setActiveCategory((prev) =>
                        prev === item.category ? null : item.category
                      )
                    }
                    className={`text-left transition-opacity focus:outline-none ${
                      activeCategory && !isSelected ? 'opacity-50 hover:opacity-80' : ''
                    }`}
                  >
                    <p className="truncate text-[11px] text-[#76736C]">{item.category}</p>
                    <p className="mt-0.5 text-[16px] font-medium tracking-tight text-[#1D1C1A] tabular-nums">
                      {formatCurrency(item.amount, currency, { decimals: 0 })}
                    </p>
                  </button>
                );
              })}
            </div>

            {dominant && (
              <div className="hidden text-right sm:block">
                <span className="inline-block rounded-full bg-[#1D1C1A] px-2.5 py-0.5 text-[10px] font-medium text-[#FAF9F6] tabular-nums">
                  {formatPercentage(dominant.percentage, { decimals: 0 })}
                </span>
                <p className="mt-1 text-[11px] text-[#76736C]">{dominant.category}</p>
                <p className="text-[15px] font-medium text-[#1D1C1A] tabular-nums">
                  {formatCurrency(dominant.amount, currency, { decimals: 0 })}
                </p>
              </div>
            )}
          </div>

          {/* Segmented horizontal hatched bar */}
          <div className="mt-4 flex h-9 w-full overflow-hidden rounded-xl border border-[#DFDDD5] bg-[#F2F1EC]">
            {topCategories.map((item, idx) => {
              const style = SEGMENT_STYLES[idx % SEGMENT_STYLES.length]!;
              const isSelected = dominant?.category === item.category;
              return (
                <button
                  key={item.category}
                  type="button"
                  onClick={() =>
                    setActiveCategory((prev) =>
                      prev === item.category ? null : item.category
                    )
                  }
                  style={{
                    width: `${Math.max(8, item.percentage)}%`,
                    background: style.pattern,
                  }}
                  title={`${item.category}: ${formatCurrency(item.amount, currency)} (${formatPercentage(item.percentage)})`}
                  aria-label={`${item.category} ${formatPercentage(item.percentage)}`}
                  className={`relative h-full border-r border-[#FAF9F6] last:border-r-0 transition-opacity focus:outline-none ${
                    isSelected ? 'ring-1 ring-inset ring-[#2A2926]/25' : 'hover:opacity-90'
                  }`}
                />
              );
            })}
          </div>
        </>
      )}
    </SurfaceCard>
  );
}
