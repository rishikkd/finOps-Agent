import { ArrowRight, Sparkles } from 'lucide-react';
import type {
  CategoryBreakdownItem,
  FinancialAccount,
  IllustrativeInsight,
  MonthlyAggregate,
  NavSectionId,
  ReconciliationRecord,
  Transaction,
  WorkspaceSettings,
} from '../types/finops';
import {
  computeOverviewMetrics,
  computePeriodDelta,
} from '../utils/calculations';
import {
  formatCurrency,
  formatDate,
  formatPercentage,
  isValidAmount,
} from '../utils/formatters';
import { AccountShowcaseCard } from '../components/charts/AccountShowcaseCard';
import { IncomeExpenseChart } from '../components/charts/IncomeExpenseChart';
import { MonthlySpendingChart } from '../components/charts/MonthlySpendingChart';
import { ReconciliationGaugeCard } from '../components/charts/ReconciliationGaugeCard';
import { Sparkline } from '../components/charts/Sparkline';
import { SpendingCategoriesCard } from '../components/charts/SpendingCategoriesCard';
import { TransactionActivityChart } from '../components/charts/TransactionActivityChart';
import { EmptyState, PillButton, StatusBadge, SurfaceCard } from '../components/ui/Primitives';

interface OverviewPageProps {
  accounts: FinancialAccount[];
  selectedAccountId: string;
  onSelectAccount: (accountId: string) => void;
  transactions: Transaction[];
  reconciliations: ReconciliationRecord[];
  aggregates: MonthlyAggregate[];
  categories: CategoryBreakdownItem[];
  categoryMonthFilter: string;
  availableMonths: Array<{ key: string; label: string }>;
  onCategoryMonthChange: (month: string) => void;
  insights: IllustrativeInsight[];
  settings: WorkspaceSettings;
  onNavigate: (section: NavSectionId) => void;
  onOpenImport: () => void;
}

export function OverviewPage({
  accounts,
  selectedAccountId,
  onSelectAccount,
  transactions,
  reconciliations,
  aggregates,
  categories,
  categoryMonthFilter,
  availableMonths,
  onCategoryMonthChange,
  insights,
  settings,
  onNavigate,
  onOpenImport,
}: OverviewPageProps) {
  const metrics = computeOverviewMetrics(accounts, transactions, reconciliations);
  const currency = settings.currency;

  const balanceSeries = aggregates.reduce<number[]>((acc, item) => {
    const prev = acc[acc.length - 1] ?? 420000;
    acc.push(prev + item.net);
    return acc;
  }, []);

  const incomeSeries = aggregates.map((a) => a.income);
  const expenseSeries = aggregates.map((a) => a.expenses);
  const reconciliationSeries = [76, 79, 81, 84, 83, metrics.reconciliationRate ?? 83];

  const lastTwo = aggregates.slice(-2);
  const incomeDelta =
    lastTwo.length === 2 ? computePeriodDelta(lastTwo[1]!.income, lastTwo[0]!.income) : null;
  const expenseDelta =
    lastTwo.length === 2 ? computePeriodDelta(lastTwo[1]!.expenses, lastTwo[0]!.expenses) : null;
  const balanceDelta =
    balanceSeries.length >= 2
      ? computePeriodDelta(
          balanceSeries[balanceSeries.length - 1]!,
          balanceSeries[balanceSeries.length - 2]!
        )
      : null;

  const matchedVolume = reconciliations
    .filter((r) => r.discrepancyType === 'matched' || r.reviewStatus === 'approved' || r.reviewStatus === 'resolved')
    .reduce((sum, r) => sum + (isValidAmount(r.ledgerAmount) ? Math.abs(r.ledgerAmount) : 0), 0);

  const recentTransactions = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 4);

  const kpiCards = [
    {
      label: 'Total Balance',
      value: formatCurrency(metrics.totalBalance, currency),
      delta: balanceDelta,
      positiveIsGood: true,
      series: balanceSeries,
    },
    {
      label: 'Total Income',
      value: formatCurrency(metrics.totalIncome, currency),
      delta: incomeDelta,
      positiveIsGood: true,
      series: incomeSeries,
    },
    {
      label: 'Total Expenses',
      value: formatCurrency(metrics.totalExpenses, currency),
      delta: expenseDelta,
      positiveIsGood: false,
      series: expenseSeries,
    },
    {
      label: 'Reconciliation Rate',
      value: formatPercentage(metrics.reconciliationRate),
      delta:
        metrics.reconciliationRate !== null
          ? Math.round((metrics.reconciliationRate - 80) * 10) / 10
          : null,
      positiveIsGood: true,
      series: reconciliationSeries,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top 4 KPI strip matching Juice Lab compact horizontal layout */}
      <SurfaceCard className="grid grid-cols-1 divide-y divide-[#E7E5DE] sm:grid-cols-2 sm:divide-y-0 sm:divide-x xl:grid-cols-4">
        {kpiCards.map((kpi) => {
          const isPositive = kpi.delta !== null && kpi.delta >= 0;
          const isGood = kpi.positiveIsGood ? isPositive : !isPositive;
          return (
            <div key={kpi.label} className="flex items-center justify-between gap-3 px-5 py-4">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#76736C]">{kpi.label}</p>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="truncate text-[22px] font-medium tracking-[-0.02em] text-[#1D1C1A] tabular-nums">
                    {kpi.value}
                  </span>
                  {kpi.delta !== null && (
                    <span
                      className={`text-[11px] font-medium tabular-nums ${
                        isGood ? 'text-[#4F7A5A]' : 'text-[#B45B49]'
                      }`}
                    >
                      {formatPercentage(kpi.delta, { showSign: true })}
                    </span>
                  )}
                </div>
              </div>
              <Sparkline values={kpi.series} />
            </div>
          );
        })}
      </SurfaceCard>

      {/* Main Juice Lab Bento Layout */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <AccountShowcaseCard
            accounts={accounts}
            selectedAccountId={selectedAccountId}
            onSelectAccount={onSelectAccount}
            transactions={transactions}
            currency={currency}
            onInspectLedger={() => onNavigate('transactions')}
          />
        </div>

        <div className="flex flex-col gap-5 lg:col-span-8">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <MonthlySpendingChart
              aggregates={aggregates}
              currency={currency}
              onViewAll={() => onNavigate('analytics')}
            />
            <IncomeExpenseChart
              aggregates={aggregates}
              currency={currency}
              onExplore={() => onNavigate('analytics')}
            />
          </div>

          <SpendingCategoriesCard
            categories={categories}
            currency={currency}
            monthFilter={categoryMonthFilter}
            availableMonths={availableMonths}
            onMonthChange={onCategoryMonthChange}
          />

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <TransactionActivityChart
              aggregates={aggregates}
              currency={currency}
              onViewTransactions={() => onNavigate('transactions')}
            />
            <ReconciliationGaugeCard
              rate={metrics.reconciliationRate}
              matchedCount={metrics.matchedCount}
              totalCount={metrics.totalReconciliationCount}
              matchedVolume={matchedVolume > 0 ? matchedVolume : null}
              currency={currency}
              onViewAll={() => onNavigate('reconciliation')}
            />
          </div>
        </div>
      </div>

      {/* Bottom Quiet Strip: Recent Ledger Activity + Illustrative Observations */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <SurfaceCard className="p-5 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[14px] font-medium tracking-tight text-[#1D1C1A]">
                Recent Transactions
              </h3>
              <p className="text-[11px] text-[#76736C]">Latest posted and flagged ledger activity</p>
            </div>
            <PillButton onClick={() => onNavigate('transactions')}>
              View Ledger
              <ArrowRight className="h-3 w-3" />
            </PillButton>
          </div>

          {recentTransactions.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="No transactions recorded"
                description="Import a CSV batch or record an entry to populate your operational ledger."
                actionLabel="Import Transactions"
                onAction={onOpenImport}
              />
            </div>
          ) : (
            <div className="mt-4 divide-y divide-[#ECEAE4]">
              {recentTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-4 py-3 first:pt-1 last:pb-1"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-[#1D1C1A]">
                      {tx.description}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#76736C]">
                      {formatDate(tx.date, settings.dateFormat)} · {tx.counterparty} · {tx.category}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <StatusBadge
                      label={tx.status}
                      tone={
                        tx.status === 'cleared'
                          ? 'sage'
                          : tx.status === 'flagged'
                            ? 'terracotta'
                            : 'champagne'
                      }
                    />
                    <span
                      className={`text-[13px] font-medium tabular-nums ${
                        isValidAmount(tx.amount) && tx.amount > 0
                          ? 'text-[#3F6649]'
                          : 'text-[#1D1C1A]'
                      }`}
                    >
                      {formatCurrency(tx.amount, currency, { showPositiveSign: true })}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard className="p-5 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-[#6E5C38]" />
              <h3 className="text-[14px] font-medium tracking-tight text-[#1D1C1A]">
                Illustrative Insights
              </h3>
            </div>
            <StatusBadge label="Sample Preview" tone="champagne" />
          </div>
          <p className="mt-1 text-[11px] text-[#76736C]">
            Static illustrative observations (no live AI model connected).
          </p>

          <div className="mt-4 space-y-2.5">
            {insights.slice(0, 2).map((ins) => (
              <div
                key={ins.id}
                className="rounded-xl border border-[#E7E5DE] bg-[#F5F4F0] p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-medium text-[#1D1C1A]">{ins.title}</p>
                  {ins.metricValue && (
                    <span className="shrink-0 text-[11px] font-medium text-[#6E5C38] tabular-nums">
                      {ins.metricValue}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[#58554F]">{ins.summary}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex justify-end">
            <PillButton onClick={() => onNavigate('insights')}>
              Open Insights
              <ArrowRight className="h-3 w-3" />
            </PillButton>
          </div>
        </SurfaceCard>
      </div>
    </div>
  );
}
