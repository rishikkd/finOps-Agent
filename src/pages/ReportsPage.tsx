import { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import type {
  FinancialAccount,
  MonthlyAggregate,
  ReconciliationRecord,
  Transaction,
  WorkspaceSettings,
} from '../types/finops';
import {
  computeCategoryBreakdown,
  computeOverviewMetrics,
  computeReconciliationSummary,
} from '../utils/calculations';
import {
  formatCurrency,
  formatPercentage,
  isValidAmount,
} from '../utils/formatters';
import { EmptyState, PillButton, StatusBadge, SurfaceCard } from '../components/ui/Primitives';

interface ReportsPageProps {
  accounts: FinancialAccount[];
  transactions: Transaction[];
  reconciliations: ReconciliationRecord[];
  aggregates: MonthlyAggregate[];
  settings: WorkspaceSettings;
  onNotify: (message: string) => void;
}

type ReportTab = 'summary' | 'expenses' | 'reconciliation' | 'monthly';

export function ReportsPage({
  accounts,
  transactions,
  reconciliations,
  aggregates,
  settings,
  onNotify,
}: ReportsPageProps) {
  const [activeTab, setActiveTab] = useState<ReportTab>('summary');

  const overview = useMemo(
    () => computeOverviewMetrics(accounts, transactions, reconciliations),
    [accounts, transactions, reconciliations]
  );

  const categories = useMemo(
    () => computeCategoryBreakdown(transactions, 'all'),
    [transactions]
  );

  const recSummary = useMemo(
    () => computeReconciliationSummary(reconciliations),
    [reconciliations]
  );

  const downloadFile = (filename: string, content: string, mimeType: string) => {
    try {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      onNotify(`Exported ${filename}`);
    } catch {
      onNotify('Export prepared (browser download unavailable in this environment).');
    }
  };

  const handleExportCsv = () => {
    const header = 'Date,Reference,Description,Counterparty,Category,Status,Amount';
    const rows = transactions.map(
      (t) =>
        `"${t.date}","${t.reference}","${t.description.replace(/"/g, '""')}","${t.counterparty.replace(/"/g, '""')}","${t.category}","${t.status}",${isValidAmount(t.amount) ? t.amount.toFixed(2) : ''}`
    );
    downloadFile('finops-agent-ledger-report.csv', [header, ...rows].join('\n'), 'text/csv');
  };

  const handleExportJson = () => {
    const payload = {
      generatedAt: '2026-12-16',
      organization: settings.organizationName,
      currency: settings.currency,
      overview,
      reconciliationSummary: recSummary,
      monthlyPerformance: aggregates,
      expenseCategories: categories,
    };
    downloadFile(
      'finops-agent-financial-report.json',
      JSON.stringify(payload, null, 2),
      'application/json'
    );
  };

  return (
    <div className="space-y-5">
      {/* Header Controls */}
      <SurfaceCard className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'summary', label: 'Financial Summary' },
              { id: 'expenses', label: 'Expense Report' },
              { id: 'reconciliation', label: 'Reconciliation Report' },
              { id: 'monthly', label: 'Monthly Performance' },
            ] as const
          ).map((tab) => (
            <PillButton
              key={tab.id}
              variant={activeTab === tab.id ? 'primary' : 'secondary'}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </PillButton>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <PillButton variant="secondary" onClick={handleExportCsv}>
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Export CSV
          </PillButton>
          <PillButton variant="primary" onClick={handleExportJson}>
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </PillButton>
        </div>
      </SurfaceCard>

      {/* Active Report Content */}
      {activeTab === 'summary' && (
        <SurfaceCard className="p-6">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#ECEAE4] pb-4">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#76736C]">
                Executive Financial Statement
              </p>
              <h2 className="mt-0.5 text-lg font-medium text-[#1D1C1A]">
                {settings.organizationName} — Consolidated Summary
              </h2>
            </div>
            <StatusBadge label={`Currency: ${settings.currency}`} tone="neutral" />
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[#E7E5DE] bg-[#F5F4F0] p-4">
              <p className="text-[11px] text-[#76736C]">Consolidated Cash</p>
              <p className="mt-1 text-xl font-medium text-[#1D1C1A] tabular-nums">
                {formatCurrency(overview.totalBalance, settings.currency)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E7E5DE] bg-[#F5F4F0] p-4">
              <p className="text-[11px] text-[#76736C]">Gross Income</p>
              <p className="mt-1 text-xl font-medium text-[#3F6649] tabular-nums">
                {formatCurrency(overview.totalIncome, settings.currency)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E7E5DE] bg-[#F5F4F0] p-4">
              <p className="text-[11px] text-[#76736C]">Total Operating Expenses</p>
              <p className="mt-1 text-xl font-medium text-[#1D1C1A] tabular-nums">
                {formatCurrency(overview.totalExpenses, settings.currency)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E7E5DE] bg-[#F5F4F0] p-4">
              <p className="text-[11px] text-[#76736C]">Net Operating Cashflow</p>
              <p className="mt-1 text-xl font-medium text-[#1D1C1A] tabular-nums">
                {formatCurrency(overview.netCashflow, settings.currency, { showPositiveSign: true })}
              </p>
            </div>
          </div>

          <div className="mt-6">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#76736C]">
              Account Positions
            </h3>
            <div className="mt-3 divide-y divide-[#ECEAE4] rounded-xl border border-[#E7E5DE]">
              {accounts.map((acc) => {
                const accNet = transactions
                  .filter((t) => t.accountId === acc.id && t.status !== 'failed' && isValidAmount(t.amount))
                  .reduce((sum, t) => sum + t.amount!, 0);
                const closing = isValidAmount(acc.openingBalance) ? acc.openingBalance + accNet : null;
                return (
                  <div
                    key={acc.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-medium text-[#1D1C1A]">
                        {acc.name} <span className="text-[#76736C]">{acc.mask}</span>
                      </p>
                      <p className="text-[11px] text-[#76736C]">{acc.institution}</p>
                    </div>
                    <div className="flex items-center gap-6 tabular-nums">
                      <div className="text-right">
                        <p className="text-[10px] text-[#76736C]">Opening</p>
                        <p className="text-[#58554F]">
                          {formatCurrency(acc.openingBalance, settings.currency)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] text-[#76736C]">Current Balance</p>
                        <p className="font-medium text-[#1D1C1A]">
                          {formatCurrency(closing, settings.currency)}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </SurfaceCard>
      )}

      {activeTab === 'expenses' && (
        <SurfaceCard className="p-6">
          <h2 className="text-base font-medium text-[#1D1C1A]">Expense Distribution Report</h2>
          <p className="text-xs text-[#76736C]">
            Categorized operating outflows derived from posted ledger records
          </p>

          {categories.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                icon={<FileText className="h-4 w-4" />}
                title="No expense records available"
                description="Import or record expense entries to populate this report."
              />
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E7E5DE] text-[11px] font-medium text-[#76736C]">
                    <th className="py-2.5 pr-4">Category</th>
                    <th className="py-2.5 px-4 text-right">Entries</th>
                    <th className="py-2.5 px-4 text-right">Share</th>
                    <th className="py-2.5 pl-4 text-right">Total Spend</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEAE4]">
                  {categories.map((cat) => (
                    <tr key={cat.category}>
                      <td className="py-3 pr-4 font-medium text-[#1D1C1A]">{cat.category}</td>
                      <td className="py-3 px-4 text-right text-[#58554F] tabular-nums">
                        {cat.transactionCount}
                      </td>
                      <td className="py-3 px-4 text-right text-[#58554F] tabular-nums">
                        {formatPercentage(cat.percentage)}
                      </td>
                      <td className="py-3 pl-4 text-right font-medium text-[#1D1C1A] tabular-nums">
                        {formatCurrency(cat.amount, settings.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </SurfaceCard>
      )}

      {activeTab === 'reconciliation' && (
        <SurfaceCard className="p-6">
          <h2 className="text-base font-medium text-[#1D1C1A]">Reconciliation Audit Report</h2>
          <p className="text-xs text-[#76736C]">
            Statement matching audit across {recSummary.total} tracked entries
          </p>

          <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-[#E7E5DE] bg-[#F5F4F0] p-4">
              <p className="text-[11px] text-[#76736C]">Match Rate</p>
              <p className="mt-1 text-lg font-medium text-[#1D1C1A] tabular-nums">
                {formatPercentage(overview.reconciliationRate)}
              </p>
            </div>
            <div className="rounded-xl border border-[#E7E5DE] bg-[#F5F4F0] p-4">
              <p className="text-[11px] text-[#76736C]">Matched</p>
              <p className="mt-1 text-lg font-medium text-[#3F6649] tabular-nums">
                {recSummary.matched}
              </p>
            </div>
            <div className="rounded-xl border border-[#E7E5DE] bg-[#F5F4F0] p-4">
              <p className="text-[11px] text-[#76736C]">Needs Review / Dispute</p>
              <p className="mt-1 text-lg font-medium text-[#994837] tabular-nums">
                {recSummary.needsReview}
              </p>
            </div>
            <div className="rounded-xl border border-[#E7E5DE] bg-[#F5F4F0] p-4">
              <p className="text-[11px] text-[#76736C]">Gross Variance</p>
              <p className="mt-1 text-lg font-medium text-[#1D1C1A] tabular-nums">
                {formatCurrency(
                  recSummary.total > 0 ? recSummary.totalVarianceAbs : null,
                  settings.currency
                )}
              </p>
            </div>
          </div>
        </SurfaceCard>
      )}

      {activeTab === 'monthly' && (
        <SurfaceCard className="p-6">
          <h2 className="text-base font-medium text-[#1D1C1A]">Monthly Performance Report</h2>
          <p className="text-xs text-[#76736C]">Chronological inflows, outflows, and net margin</p>

          {aggregates.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="No monthly performance data"
                description="Add transactions to generate monthly performance tables."
              />
            </div>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E7E5DE] text-[11px] font-medium text-[#76736C]">
                    <th className="py-2.5 pr-4">Period</th>
                    <th className="py-2.5 px-4 text-right">Income</th>
                    <th className="py-2.5 px-4 text-right">Expenses</th>
                    <th className="py-2.5 px-4 text-right">Net Cashflow</th>
                    <th className="py-2.5 pl-4 text-right">Margin</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEAE4]">
                  {aggregates.map((m) => {
                    const margin = m.income > 0 ? (m.net / m.income) * 100 : null;
                    return (
                      <tr key={m.monthKey}>
                        <td className="py-3 pr-4 font-medium text-[#1D1C1A]">{m.monthKey}</td>
                        <td className="py-3 px-4 text-right text-[#3F6649] tabular-nums">
                          {formatCurrency(m.income, settings.currency)}
                        </td>
                        <td className="py-3 px-4 text-right text-[#1D1C1A] tabular-nums">
                          {formatCurrency(m.expenses, settings.currency)}
                        </td>
                        <td className="py-3 px-4 text-right font-medium text-[#1D1C1A] tabular-nums">
                          {formatCurrency(m.net, settings.currency, { showPositiveSign: true })}
                        </td>
                        <td className="py-3 pl-4 text-right text-[#58554F] tabular-nums">
                          {formatPercentage(margin)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </SurfaceCard>
      )}
    </div>
  );
}
