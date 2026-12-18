import { useMemo, useState } from 'react';
import { ArrowUpDown, Flag, Plus, Search, X } from 'lucide-react';
import type {
  FinancialAccount,
  PaymentStatus,
  Transaction,
  TransactionCategory,
  WorkspaceSettings,
} from '../types/finops';
import {
  formatCurrency,
  formatDate,
  fromCents,
  isValidAmount,
  toCents,
} from '../utils/formatters';
import { EmptyState, PillButton, StatusBadge, SurfaceCard } from '../components/ui/Primitives';

interface TransactionsPageProps {
  transactions: Transaction[];
  accounts: FinancialAccount[];
  settings: WorkspaceSettings;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenImport: () => void;
  onUpdateTransactionStatus: (txId: string, status: PaymentStatus) => void;
}

const CATEGORIES: Array<'all' | TransactionCategory> = [
  'all',
  'Client Revenue',
  'Cloud & Infrastructure',
  'Payroll & Operations',
  'Software & SaaS',
  'Vendor & Professional',
  'Travel & T&E',
  'Treasury Yield',
  'Other',
];

const STATUSES: Array<'all' | PaymentStatus> = ['all', 'cleared', 'pending', 'flagged', 'failed'];

export function TransactionsPage({
  transactions,
  accounts,
  settings,
  searchQuery,
  onSearchChange,
  onOpenImport,
  onUpdateTransactionStatus,
}: TransactionsPageProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | TransactionCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | PaymentStatus>('all');
  const [accountFilter, setAccountFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'amount_desc' | 'amount_asc'>(
    'date_desc'
  );
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);

  const accountMap = useMemo(() => {
    const map = new Map<string, FinancialAccount>();
    for (const acc of accounts) {
      map.set(acc.id, acc);
    }
    return map;
  }, [accounts]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = transactions.filter((tx) => {
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && tx.status !== statusFilter) return false;
      if (accountFilter !== 'all' && tx.accountId !== accountFilter) return false;
      if (q) {
        const hay = `${tx.description} ${tx.counterparty} ${tx.reference} ${tx.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'date_desc') return b.date.localeCompare(a.date);
      if (sortBy === 'date_asc') return a.date.localeCompare(b.date);
      const aAmt = isValidAmount(a.amount) ? a.amount : 0;
      const bAmt = isValidAmount(b.amount) ? b.amount : 0;
      return sortBy === 'amount_desc' ? bAmt - aAmt : aAmt - bAmt;
    });
  }, [transactions, searchQuery, categoryFilter, statusFilter, accountFilter, sortBy]);

  const filteredTotals = useMemo(() => {
    let inflowCents = 0;
    let outflowCents = 0;
    for (const tx of filtered) {
      if (!isValidAmount(tx.amount) || tx.status === 'failed') continue;
      if (tx.amount >= 0) inflowCents += toCents(tx.amount);
      else outflowCents += Math.abs(toCents(tx.amount));
    }
    return {
      inflow: fromCents(inflowCents),
      outflow: fromCents(outflowCents),
    };
  }, [filtered]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    categoryFilter !== 'all' ||
    statusFilter !== 'all' ||
    accountFilter !== 'all';

  const clearFilters = () => {
    onSearchChange('');
    setCategoryFilter('all');
    setStatusFilter('all');
    setAccountFilter('all');
  };

  const statusTone = (status: PaymentStatus) => {
    if (status === 'cleared') return 'sage';
    if (status === 'flagged' || status === 'failed') return 'terracotta';
    return 'champagne';
  };

  return (
    <div className="space-y-5">
      {/* Filter & Summary Header */}
      <SurfaceCard className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <p className="text-[11px] text-[#76736C]">Matching Records</p>
              <p className="text-lg font-medium text-[#1D1C1A] tabular-nums">{filtered.length}</p>
            </div>
            <div>
              <p className="text-[11px] text-[#76736C]">Filtered Inflows</p>
              <p className="text-lg font-medium text-[#3F6649] tabular-nums">
                {formatCurrency(filtered.length > 0 ? filteredTotals.inflow : null, settings.currency)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[#76736C]">Filtered Outflows</p>
              <p className="text-lg font-medium text-[#1D1C1A] tabular-nums">
                {formatCurrency(filtered.length > 0 ? filteredTotals.outflow : null, settings.currency)}
              </p>
            </div>
          </div>

          <PillButton variant="primary" size="md" onClick={onOpenImport}>
            <Plus className="h-3.5 w-3.5" />
            Import Transactions
          </PillButton>
        </div>

        {/* Search & Filter Controls */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-[#ECEAE4] pt-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#76736C]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Filter description, vendor, ref..."
              aria-label="Search transactions table"
              className="w-full rounded-xl border border-[#E2E0D8] bg-white py-2 pl-8 pr-3 text-xs text-[#1D1C1A] placeholder-[#9A968E] focus:border-[#2A2926] focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'all' | TransactionCategory)}
            className="rounded-xl border border-[#E2E0D8] bg-white px-3 py-2 text-xs text-[#1D1C1A] focus:border-[#2A2926] focus:outline-none"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'all' ? 'All Categories' : cat}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by payment status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | PaymentStatus)}
            className="rounded-xl border border-[#E2E0D8] bg-white px-3 py-2 text-xs text-[#1D1C1A] focus:border-[#2A2926] focus:outline-none"
          >
            {STATUSES.map((st) => (
              <option key={st} value={st}>
                {st === 'all' ? 'All Statuses' : st.charAt(0).toUpperCase() + st.slice(1)}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by account"
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
            className="rounded-xl border border-[#E2E0D8] bg-white px-3 py-2 text-xs text-[#1D1C1A] focus:border-[#2A2926] focus:outline-none"
          >
            <option value="all">All Accounts</option>
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#76736C]" />
              <select
                aria-label="Sort transactions"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="w-full rounded-xl border border-[#E2E0D8] bg-white py-2 pl-8 pr-3 text-xs text-[#1D1C1A] focus:border-[#2A2926] focus:outline-none"
              >
                <option value="date_desc">Newest First</option>
                <option value="date_asc">Oldest First</option>
                <option value="amount_desc">Highest Amount</option>
                <option value="amount_asc">Lowest Amount</option>
              </select>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                aria-label="Clear filters"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#E2E0D8] bg-white text-[#58554F] hover:bg-[#EEEDE8]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </SurfaceCard>

      {/* Transactions Table */}
      <SurfaceCard className="overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title={
                transactions.length === 0
                  ? 'No transactions in ledger'
                  : 'No transactions match your filters'
              }
              description={
                transactions.length === 0
                  ? 'Import a CSV file or record a new transaction to begin tracking cashflow.'
                  : 'Adjust your search query, category, status, or account filter.'
              }
              actionLabel={transactions.length === 0 ? 'Import Transactions' : 'Clear Filters'}
              onAction={transactions.length === 0 ? onOpenImport : clearFilters}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E7E5DE] bg-[#F5F4F0] text-[11px] font-medium text-[#76736C]">
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3">Category</th>
                  <th className="px-5 py-3">Account</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEAE4]">
                {filtered.map((tx) => {
                  const account = accountMap.get(tx.accountId);
                  return (
                    <tr
                      key={tx.id}
                      onClick={() => setSelectedTx(tx)}
                      className="cursor-pointer transition-colors hover:bg-[#F5F4F0]/75"
                    >
                      <td className="whitespace-nowrap px-5 py-3.5 text-[#58554F] tabular-nums">
                        {formatDate(tx.date, settings.dateFormat)}
                      </td>
                      <td className="max-w-[280px] px-5 py-3.5">
                        <p className="truncate font-medium text-[#1D1C1A]">{tx.description}</p>
                        <p className="truncate text-[11px] text-[#76736C]">
                          {tx.counterparty} · {tx.reference}
                        </p>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-[#58554F]">
                        {tx.category}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-[#58554F]">
                        {account ? `${account.name}` : 'Unknown Account'}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5">
                        <StatusBadge
                          label={tx.status.charAt(0).toUpperCase() + tx.status.slice(1)}
                          tone={statusTone(tx.status)}
                        />
                      </td>
                      <td
                        className={`whitespace-nowrap px-5 py-3.5 text-right font-medium tabular-nums ${
                          isValidAmount(tx.amount) && tx.amount > 0
                            ? 'text-[#3F6649]'
                            : 'text-[#1D1C1A]'
                        }`}
                      >
                        {formatCurrency(tx.amount, settings.currency, { showPositiveSign: true })}
                      </td>
                      <td
                        className="whitespace-nowrap px-5 py-3.5 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateTransactionStatus(
                              tx.id,
                              tx.status === 'flagged' ? 'cleared' : 'flagged'
                            )
                          }
                          aria-label={
                            tx.status === 'flagged'
                              ? `Mark ${tx.description} cleared`
                              : `Flag ${tx.description}`
                          }
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-medium transition-colors ${
                            tx.status === 'flagged'
                              ? 'border-[#D6E6DA] bg-[#EFF5F0] text-[#3F6649] hover:bg-[#E1EDE4]'
                              : 'border-[#E2E0D8] bg-white text-[#58554F] hover:bg-[#F0EFEA]'
                          }`}
                        >
                          <Flag className="h-2.5 w-2.5" />
                          {tx.status === 'flagged' ? 'Clear' : 'Flag'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>

      {/* Transaction Detail Modal */}
      {selectedTx && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Transaction Details"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1C1A]/30 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#E2E0D8] bg-[#FAF9F6] p-5 shadow-card">
            <div className="flex items-start justify-between border-b border-[#ECEAE4] pb-3">
              <div>
                <p className="text-[11px] text-[#76736C]">{selectedTx.reference}</p>
                <h3 className="mt-0.5 text-sm font-medium text-[#1D1C1A]">
                  {selectedTx.description}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                aria-label="Close transaction detail"
                className="rounded-full p-1 text-[#76736C] hover:bg-[#EEEDE8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <dl className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-[#76736C]">Date</dt>
                <dd className="font-medium text-[#1D1C1A]">
                  {formatDate(selectedTx.date, settings.dateFormat)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#76736C]">Counterparty</dt>
                <dd className="font-medium text-[#1D1C1A]">{selectedTx.counterparty}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#76736C]">Category</dt>
                <dd className="font-medium text-[#1D1C1A]">{selectedTx.category}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#76736C]">Account</dt>
                <dd className="font-medium text-[#1D1C1A]">
                  {accountMap.get(selectedTx.accountId)?.name ?? 'Unknown'}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#76736C]">Amount</dt>
                <dd className="font-medium text-[#1D1C1A] tabular-nums">
                  {formatCurrency(selectedTx.amount, settings.currency, { showPositiveSign: true })}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#76736C]">Status</dt>
                <dd>
                  <StatusBadge label={selectedTx.status} tone={statusTone(selectedTx.status)} />
                </dd>
              </div>
              {selectedTx.notes && (
                <div className="rounded-xl border border-[#ECEAE4] bg-[#F5F4F0] p-3 text-[11px] text-[#58554F]">
                  {selectedTx.notes}
                </div>
              )}
            </dl>

            <div className="mt-5 flex justify-end gap-2 border-t border-[#ECEAE4] pt-3">
              <PillButton
                onClick={() => {
                  const next: PaymentStatus =
                    selectedTx.status === 'flagged' ? 'cleared' : 'flagged';
                  onUpdateTransactionStatus(selectedTx.id, next);
                  setSelectedTx({ ...selectedTx, status: next });
                }}
              >
                {selectedTx.status === 'flagged' ? 'Mark Cleared' : 'Flag Entry'}
              </PillButton>
              <PillButton variant="primary" onClick={() => setSelectedTx(null)}>
                Done
              </PillButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
