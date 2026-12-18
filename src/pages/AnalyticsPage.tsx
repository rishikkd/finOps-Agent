import { useMemo, useState } from 'react';
import type {
  MonthlyAggregate,
  Transaction,
  WorkspaceSettings,
} from '../types/finops';
import {
  computeCategoryBreakdown,
  computeOverviewMetrics,
} from '../utils/calculations';
import {
  formatCurrency,
  formatPercentage,
  isValidAmount,
} from '../utils/formatters';
import { IncomeExpenseChart } from '../components/charts/IncomeExpenseChart';
import { MonthlySpendingChart } from '../components/charts/MonthlySpendingChart';
import { SpendingCategoriesCard } from '../components/charts/SpendingCategoriesCard';
import { TransactionActivityChart } from '../components/charts/TransactionActivityChart';
import { EmptyState, PillButton, SurfaceCard } from '../components/ui/Primitives';

interface AnalyticsPageProps {
  transactions: Transaction[];
  aggregates: MonthlyAggregate[];
  availableMonths: Array<{ key: string; label: string }>;
  settings: WorkspaceSettings;
}

export function AnalyticsPage({
  transactions,
  aggregates,
  availableMonths,
  settings,
}: AnalyticsPageProps) {
  const [periodSlice, setPeriodSlice] = useState<'3m' | '6m' | 'all'>('6m');
  const [categoryMonth, setCategoryMonth] = useState<string>('all');

  const slicedAggregates = useMemo(() => {
    if (periodSlice === '3m') return aggregates.slice(-3);
    if (periodSlice === '6m') return aggregates.slice(-6);
    return aggregates;
  }, [aggregates, periodSlice]);

  const categories = useMemo(
    () => computeCategoryBreakdown(transactions, categoryMonth),
    [transactions, categoryMonth]
  );

  const overview = useMemo(
    () => computeOverviewMetrics([], transactions, []),
    [transactions]
  );

  const totalIncome = overview.totalIncome;
  const totalExpenses = overview.totalExpenses;
  const netMargin =
    isValidAmount(totalIncome) && totalIncome > 0 && isValidAmount(overview.netCashflow)
      ? Math.round((overview.netCashflow / totalIncome) * 1000) / 10
      : null;

  const avgMonthlyBurn =
    slicedAggregates.length > 0
      ? Math.round(
          (slicedAggregates.reduce((sum, m) => sum + m.expenses, 0) / slicedAggregates.length) * 100
        ) / 100
      : null;

  const expenseCoverageRatio =
    isValidAmount(totalIncome) && isValidAmount(totalExpenses) && totalExpenses > 0
      ? Math.round((totalIncome / totalExpenses) * 100) / 100
      : null;

  const flaggedTotal = transactions
    .filter((t) => t.status === 'flagged' && isValidAmount(t.amount))
    .reduce((sum, t) => sum + Math.abs(t.amount!), 0);

  return (
    <div className="space-y-5">
      {/* Period Selector & Performance Indicators */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-medium text-[#1D1C1A]">Financial Performance Indicators</h2>
          <p className="text-[11px] text-[#76736C]">
            Calculated directly from underlying posted ledger entries
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {(
            [
              { id: '3m', label: 'Last 3 Months' },
              { id: '6m', label: 'Last 6 Months' },
              { id: 'all', label: 'All Periods' },
            ] as const
          ).map((p) => (
            <PillButton
              key={p.id}
              variant={periodSlice === p.id ? 'primary' : 'secondary'}
              onClick={() => setPeriodSlice(p.id)}
            >
              {p.label}
            </PillButton>
          ))}
        </div>
      </div>

      <SurfaceCard className="grid grid-cols-1 divide-y divide-[#E7E5DE] sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
        <div className="p-4">
          <p className="text-[11px] text-[#76736C]">Net Operating Margin</p>
          <p className="mt-1 text-xl font-medium text-[#1D1C1A] tabular-nums">
            {formatPercentage(netMargin)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#4F7A5A]">Operating surplus ratio</p>
        </div>
        <div className="p-4">
          <p className="text-[11px] text-[#76736C]">Avg Monthly Spend</p>
          <p className="mt-1 text-xl font-medium text-[#1D1C1A] tabular-nums">
            {formatCurrency(avgMonthlyBurn, settings.currency)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#76736C]">
            Across {slicedAggregates.length} active month(s)
          </p>
        </div>
        <div className="p-4">
          <p className="text-[11px] text-[#76736C]">Income / Expense Coverage</p>
          <p className="mt-1 text-xl font-medium text-[#1D1C1A] tabular-nums">
            {expenseCoverageRatio !== null ? `${expenseCoverageRatio.toFixed(2)}x` : '—'}
          </p>
          <p className="mt-0.5 text-[11px] text-[#76736C]">Cashflow sustainability</p>
        </div>
        <div className="p-4">
          <p className="text-[11px] text-[#76736C]">Flagged Exposure</p>
          <p className="mt-1 text-xl font-medium text-[#994837] tabular-nums">
            {formatCurrency(transactions.length > 0 ? flaggedTotal : null, settings.currency)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#76736C]">Entries awaiting verification</p>
        </div>
      </SurfaceCard>

      {/* Primary Charts Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <MonthlySpendingChart
          aggregates={slicedAggregates}
          currency={settings.currency}
          title="Monthly Spending Trend"
          subtitle="Expense cadence across selected horizon"
        />
        <IncomeExpenseChart aggregates={slicedAggregates} currency={settings.currency} />
      </div>

      <SpendingCategoriesCard
        categories={categories}
        currency={settings.currency}
        monthFilter={categoryMonth}
        availableMonths={availableMonths}
        onMonthChange={setCategoryMonth}
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <TransactionActivityChart aggregates={slicedAggregates} currency={settings.currency} />
        </div>

        <SurfaceCard className="overflow-hidden p-5 lg:col-span-7">
          <h3 className="text-[14px] font-medium text-[#1D1C1A]">Monthly Performance Breakdown</h3>
          <p className="text-[11px] text-[#76736C]">
            Period-over-period inflows, outflows, and net surplus
          </p>

          {slicedAggregates.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="No period breakdown available"
                description="Add transactions to view monthly inflows and outflows."
              />
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E7E5DE] text-[11px] font-medium text-[#76736C]">
                    <th className="py-2 pr-3">Month</th>
                    <th className="py-2 px-3 text-right">Income</th>
                    <th className="py-2 px-3 text-right">Expenses</th>
                    <th className="py-2 px-3 text-right">Net</th>
                    <th className="py-2 pl-3 text-right">Entries</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEAE4]">
                  {slicedAggregates.map((row) => (
                    <tr key={row.monthKey}>
                      <td className="py-2.5 pr-3 font-medium text-[#1D1C1A]">{row.monthKey}</td>
                      <td className="py-2.5 px-3 text-right text-[#3F6649] tabular-nums">
                        {formatCurrency(row.income, settings.currency)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-[#1D1C1A] tabular-nums">
                        {formatCurrency(row.expenses, settings.currency)}
                      </td>
                      <td
                        className={`py-2.5 px-3 text-right font-medium tabular-nums ${
                          row.net >= 0 ? 'text-[#3F6649]' : 'text-[#994837]'
                        }`}
                      >
                        {formatCurrency(row.net, settings.currency, { showPositiveSign: true })}
                      </td>
                      <td className="py-2.5 pl-3 text-right text-[#76736C] tabular-nums">
                        {row.transactionCount}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SurfaceCard>
      </div>
    </div>
  );
}
