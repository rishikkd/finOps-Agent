import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, FileSpreadsheet, Plus, X } from 'lucide-react';
import type {
  FinancialAccount,
  PaymentStatus,
  Transaction,
  TransactionCategory,
  TransactionType,
} from '../../types/finops';
import { parseTransactionsCsv } from '../../utils/csvImport';
import { formatCurrency } from '../../utils/formatters';
import { PillButton } from '../ui/Primitives';

interface ImportTransactionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  accounts: FinancialAccount[];
  currency: string;
  onImportTransactions: (newTransactions: Transaction[]) => void;
}

const CATEGORIES: TransactionCategory[] = [
  'Client Revenue',
  'Cloud & Infrastructure',
  'Payroll & Operations',
  'Software & SaaS',
  'Vendor & Professional',
  'Travel & T&E',
  'Treasury Yield',
  'Other',
];

const SAMPLE_CSV = `date,description,counterparty,category,amount,status
2026-12-16,Q4 Enterprise Expansion — Solaris Labs,Solaris Labs,Client Revenue,18500.00,cleared
2026-12-16,Cloudflare Enterprise Edge Network,Cloudflare Inc.,Cloud & Infrastructure,-1420.50,cleared`;

export function ImportTransactionsModal({
  isOpen,
  onClose,
  accounts,
  currency,
  onImportTransactions,
}: ImportTransactionsModalProps) {
  const [mode, setMode] = useState<'manual' | 'csv'>('manual');

  // Manual entry state
  const [date, setDate] = useState('2026-12-16');
  const [description, setDescription] = useState('');
  const [counterparty, setCounterparty] = useState('');
  const [category, setCategory] = useState<TransactionCategory>('Client Revenue');
  const [accountId, setAccountId] = useState(accounts[0]?.id ?? 'acc-operating');
  const [type, setType] = useState<TransactionType>('expense');
  const [amountInput, setAmountInput] = useState('');
  const [status, setStatus] = useState<PaymentStatus>('cleared');
  const [manualError, setManualError] = useState<string | null>(null);

  // CSV batch import state
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [csvResult, setCsvResult] = useState<ReturnType<typeof parseTransactionsCsv> | null>(null);

  if (!isOpen) return null;

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setManualError(null);

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setManualError('Please provide a valid transaction date (YYYY-MM-DD).');
      return;
    }
    const cleanDesc = description.trim();
    if (!cleanDesc) {
      setManualError('Description is required.');
      return;
    }
    const cleanCounterparty = counterparty.trim() || 'Unspecified Counterparty';
    const parsed = Number(amountInput.replace(/[$,\s]/g, ''));
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setManualError('Please enter a valid positive amount greater than zero.');
      return;
    }

    const signedAmount = type === 'income' ? Math.round(parsed * 100) / 100 : -Math.round(parsed * 100) / 100;

    const newTx: Transaction = {
      id: `tx-man-${Date.now()}`,
      date,
      description: cleanDesc,
      counterparty: cleanCounterparty,
      category,
      accountId,
      type,
      amount: signedAmount,
      status,
      reference: `MAN-${String(Math.floor(1000 + Math.random() * 9000))}`,
    };

    onImportTransactions([newTx]);
    setDescription('');
    setCounterparty('');
    setAmountInput('');
    onClose();
  };

  const handleCsvFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvText(reader.result);
        setCsvResult(parseTransactionsCsv(reader.result, accountId));
      }
    };
    reader.readAsText(file);
  };

  const handleValidateCsv = () => {
    const parsed = parseTransactionsCsv(csvText, accountId);
    setCsvResult(parsed);
  };

  const handleCommitCsv = () => {
    const parsed = csvResult ?? parseTransactionsCsv(csvText, accountId);
    setCsvResult(parsed);
    if (parsed.validTransactions.length === 0) return;
    onImportTransactions(parsed.validTransactions);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1D1C1A]/35 p-4 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-xl rounded-2xl border border-[#E2E0D8] bg-[#FAF9F6] p-6 shadow-card">
        <div className="flex items-center justify-between border-b border-[#ECEAE4] pb-3.5">
          <div>
            <h2 id="import-modal-title" className="text-base font-medium text-[#1D1C1A]">
              Import or Record Transactions
            </h2>
            <p className="text-xs text-[#76736C]">
              All ledger metrics and charts recalculate automatically upon import.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 items-center justify-center rounded-full text-[#76736C] hover:bg-[#EEEDE8] hover:text-[#1D1C1A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode toggle */}
        <div className="mt-4 flex gap-2">
          <PillButton
            variant={mode === 'manual' ? 'primary' : 'secondary'}
            onClick={() => setMode('manual')}
          >
            <Plus className="h-3.5 w-3.5" />
            Single Entry
          </PillButton>
          <PillButton
            variant={mode === 'csv' ? 'primary' : 'secondary'}
            onClick={() => setMode('csv')}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            CSV Batch Import
          </PillButton>
        </div>

        {mode === 'manual' ? (
          <form onSubmit={handleManualSubmit} className="mt-4 space-y-3.5">
            {manualError && (
              <div className="flex items-center gap-2 rounded-xl border border-[#EED8D3] bg-[#F9F0EE] px-3 py-2 text-xs text-[#994837]">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                {manualError}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs">
                <span className="font-medium text-[#3D3B37]">Date</span>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E2E0D8] bg-white px-3 py-2 text-xs text-[#1D1C1A] focus:border-[#2A2926] focus:outline-none"
                />
              </label>

              <label className="block text-xs">
                <span className="font-medium text-[#3D3B37]">Transaction Type</span>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as TransactionType)}
                  className="mt-1 w-full rounded-xl border border-[#E2E0D8] bg-white px-3 py-2 text-xs text-[#1D1C1A] focus:border-[#2A2926] focus:outline-none"
                >
                  <option value="expense">Expense (Outflow)</option>
                  <option value="income">Income (Inflow)</option>
                </select>
              </label>
            </div>

            <label className="block text-xs">
              <span className="font-medium text-[#3D3B37]">Description</span>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Monthly Cloud Compute Settlement"
                className="mt-1 w-full rounded-xl border border-[#E2E0D8] bg-white px-3 py-2 text-xs text-[#1D1C1A] focus:border-[#2A2926] focus:outline-none"
              />
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs">
                <span className="font-medium text-[#3D3B37]">Counterparty</span>
                <input
                  type="text"
                  value={counterparty}
                  onChange={(e) => setCounterparty(e.target.value)}
                  placeholder="e.g. Amazon Web Services"
                  className="mt-1 w-full rounded-xl border border-[#E2E0D8] bg-white px-3 py-2 text-xs text-[#1D1C1A] focus:border-[#2A2926] focus:outline-none"
                />
              </label>

              <label className="block text-xs">
                <span className="font-medium text-[#3D3B37]">Amount ({currency})</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="1250.00"
                  className="mt-1 w-full rounded-xl border border-[#E2E0D8] bg-white px-3 py-2 text-xs text-[#1D1C1A] tabular-nums focus:border-[#2A2926] focus:outline-none"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block text-xs">
                <span className="font-medium text-[#3D3B37]">Category</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as TransactionCategory)}
                  className="mt-1 w-full rounded-xl border border-[#E2E0D8] bg-white px-3 py-2 text-xs text-[#1D1C1A] focus:border-[#2A2926] focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs">
                <span className="font-medium text-[#3D3B37]">Account</span>
                <select
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E2E0D8] bg-white px-3 py-2 text-xs text-[#1D1C1A] focus:border-[#2A2926] focus:outline-none"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs">
                <span className="font-medium text-[#3D3B37]">Status</span>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as PaymentStatus)}
                  className="mt-1 w-full rounded-xl border border-[#E2E0D8] bg-white px-3 py-2 text-xs text-[#1D1C1A] focus:border-[#2A2926] focus:outline-none"
                >
                  <option value="cleared">Cleared</option>
                  <option value="pending">Pending</option>
                  <option value="flagged">Flagged</option>
                </select>
              </label>
            </div>

            <div className="flex justify-end gap-2 border-t border-[#ECEAE4] pt-4">
              <PillButton variant="secondary" size="md" onClick={onClose}>
                Cancel
              </PillButton>
              <PillButton type="submit" variant="primary" size="md">
                Add Transaction
              </PillButton>
            </div>
          </form>
        ) : (
          <div className="mt-4 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-[#3D3B37]">
                Target Account:
                <select
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  className="ml-2 rounded-lg border border-[#E2E0D8] bg-white px-2.5 py-1 text-xs text-[#1D1C1A]"
                >
                  {accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="cursor-pointer rounded-full border border-[#E2E0D8] bg-white px-3 py-1 text-[11px] font-medium text-[#3D3B37] hover:bg-[#F0EFEA]">
                Upload .CSV File
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleCsvFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            <textarea
              value={csvText}
              onChange={(e) => {
                setCsvText(e.target.value);
                setCsvResult(null);
              }}
              rows={5}
              aria-label="CSV transaction rows"
              className="w-full rounded-xl border border-[#E2E0D8] bg-white p-3 font-mono text-[11px] text-[#1D1C1A] focus:border-[#2A2926] focus:outline-none"
            />

            {csvResult && (
              <div className="space-y-2 rounded-xl border border-[#E2E0D8] bg-[#F5F4F0] p-3 text-xs">
                <div className="flex items-center gap-2 font-medium text-[#3F6649]">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {csvResult.validTransactions.length} valid row(s) ready to import
                </div>
                {csvResult.validTransactions.slice(0, 3).map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-center justify-between text-[11px] text-[#58554F]"
                  >
                    <span className="truncate pr-3">{tx.description}</span>
                    <span className="tabular-nums font-medium text-[#1D1C1A]">
                      {formatCurrency(tx.amount, currency, { showPositiveSign: true })}
                    </span>
                  </div>
                ))}
                {csvResult.errors.map((err) => (
                  <p key={`${err.line}-${err.message}`} className="text-[11px] text-[#994837]">
                    Line {err.line}: {err.message}
                  </p>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 border-t border-[#ECEAE4] pt-4">
              <PillButton variant="secondary" size="md" onClick={handleValidateCsv}>
                Validate CSV
              </PillButton>
              <PillButton variant="primary" size="md" onClick={handleCommitCsv}>
                Import Rows
              </PillButton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
