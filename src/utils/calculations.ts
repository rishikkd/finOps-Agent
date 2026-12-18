import type {
  CategoryBreakdownItem,
  FinancialAccount,
  MonthlyAggregate,
  ReconciliationRecord,
  Transaction,
  TransactionCategory,
} from '../types/finops';
import { fromCents, isValidAmount, toCents } from './formatters';

export interface OverviewMetrics {
  totalBalance: number | null;
  totalIncome: number | null;
  totalExpenses: number | null;
  netCashflow: number | null;
  reconciliationRate: number | null;
  matchedCount: number;
  totalReconciliationCount: number;
  unavailableAmountCount: number;
}

/**
 * Calculates account current balance from openingBalance + signed valid transactions.
 * Returns null if openingBalance is unavailable.
 */
export function computeAccountBalance(
  account: FinancialAccount,
  transactions: Transaction[]
): number | null {
  if (!isValidAmount(account.openingBalance)) {
    return null;
  }
  let cents = toCents(account.openingBalance);
  for (const tx of transactions) {
    if (tx.accountId !== account.id) continue;
    if (tx.status === 'failed') continue;
    if (!isValidAmount(tx.amount)) continue;
    cents += toCents(tx.amount);
  }
  return fromCents(cents);
}

/**
 * Computes top-level FinOps metrics strictly from underlying accounts, transactions,
 * and reconciliation records. Returns null for metrics with no valid underlying data.
 */
export function computeOverviewMetrics(
  accounts: FinancialAccount[],
  transactions: Transaction[],
  reconciliations: ReconciliationRecord[]
): OverviewMetrics {
  let balanceCents = 0;
  let hasValidAccount = false;

  for (const acc of accounts) {
    const bal = computeAccountBalance(acc, transactions);
    if (isValidAmount(bal)) {
      balanceCents += toCents(bal);
      hasValidAccount = true;
    }
  }

  let incomeCents = 0;
  let expenseCents = 0;
  let hasValidIncome = false;
  let hasValidExpense = false;
  let unavailableAmountCount = 0;

  for (const tx of transactions) {
    if (!isValidAmount(tx.amount)) {
      unavailableAmountCount += 1;
      continue;
    }
    if (tx.status === 'failed') {
      continue;
    }
    if (tx.type === 'income' || tx.amount > 0) {
      incomeCents += Math.abs(toCents(tx.amount));
      hasValidIncome = true;
    } else {
      expenseCents += Math.abs(toCents(tx.amount));
      hasValidExpense = true;
    }
  }

  const totalReconciliationCount = reconciliations.length;
  const matchedCount = reconciliations.filter(
    (rec) => rec.discrepancyType === 'matched' || rec.reviewStatus === 'resolved' || rec.reviewStatus === 'approved'
  ).length;

  const reconciliationRate =
    totalReconciliationCount > 0
      ? Math.round((matchedCount / totalReconciliationCount) * 1000) / 10
      : null;

  const totalIncome = transactions.length > 0 && hasValidIncome ? fromCents(incomeCents) : transactions.length === 0 ? null : 0;
  const totalExpenses = transactions.length > 0 && hasValidExpense ? fromCents(expenseCents) : transactions.length === 0 ? null : 0;
  const netCashflow =
    isValidAmount(totalIncome) || isValidAmount(totalExpenses)
      ? fromCents(incomeCents - expenseCents)
      : null;

  return {
    totalBalance: hasValidAccount ? fromCents(balanceCents) : null,
    totalIncome,
    totalExpenses,
    netCashflow,
    reconciliationRate,
    matchedCount,
    totalReconciliationCount,
    unavailableAmountCount,
  };
}

/**
 * Aggregates transactions into chronologically sorted monthly buckets.
 */
export function computeMonthlyAggregates(transactions: Transaction[]): MonthlyAggregate[] {
  const map = new Map<
    string,
    { incomeCents: number; expenseCents: number; count: number }
  >();

  for (const tx of transactions) {
    if (!tx.date || tx.date.length < 7) continue;
    const monthKey = tx.date.slice(0, 7);
    const entry = map.get(monthKey) ?? { incomeCents: 0, expenseCents: 0, count: 0 };
    entry.count += 1;

    if (isValidAmount(tx.amount) && tx.status !== 'failed') {
      if (tx.type === 'income' || tx.amount > 0) {
        entry.incomeCents += Math.abs(toCents(tx.amount));
      } else {
        entry.expenseCents += Math.abs(toCents(tx.amount));
      }
    }
    map.set(monthKey, entry);
  }

  const keys = Array.from(map.keys()).sort();
  return keys.map((monthKey) => {
    const entry = map.get(monthKey)!;
    const [yearStr, monthStr] = monthKey.split('-');
    const parsedDate = new Date(Number(yearStr), Number(monthStr) - 1, 1);
    const label = Number.isNaN(parsedDate.getTime())
      ? monthKey
      : new Intl.DateTimeFormat('en-US', { month: 'short' }).format(parsedDate);

    return {
      monthKey,
      label,
      income: fromCents(entry.incomeCents),
      expenses: fromCents(entry.expenseCents),
      net: fromCents(entry.incomeCents - entry.expenseCents),
      transactionCount: entry.count,
    };
  });
}

/**
 * Computes expense breakdown by category, sorted largest to smallest.
 */
export function computeCategoryBreakdown(
  transactions: Transaction[],
  monthFilter?: string
): CategoryBreakdownItem[] {
  const map = new Map<TransactionCategory, { cents: number; count: number }>();
  let totalExpenseCents = 0;

  for (const tx of transactions) {
    if (monthFilter && monthFilter !== 'all' && !tx.date.startsWith(monthFilter)) {
      continue;
    }
    if (tx.status === 'failed' || !isValidAmount(tx.amount)) continue;
    if (tx.type !== 'expense' && tx.amount >= 0) continue;

    const absCents = Math.abs(toCents(tx.amount));
    totalExpenseCents += absCents;
    const existing = map.get(tx.category) ?? { cents: 0, count: 0 };
    existing.cents += absCents;
    existing.count += 1;
    map.set(tx.category, existing);
  }

  if (totalExpenseCents === 0) {
    return [];
  }

  return Array.from(map.entries())
    .map(([category, data]) => ({
      category,
      amount: fromCents(data.cents),
      percentage: Math.round((data.cents / totalExpenseCents) * 1000) / 10,
      transactionCount: data.count,
    }))
    .sort((a, b) => b.amount - a.amount);
}

/**
 * Computes exact signed variance between ledgerAmount and statementAmount.
 * Returns null if either amount is missing/unavailable.
 */
export function computeDiscrepancyAmount(
  ledgerAmount: number | null | undefined,
  statementAmount: number | null | undefined
): number | null {
  if (!isValidAmount(ledgerAmount) || !isValidAmount(statementAmount)) {
    return null;
  }
  return fromCents(toCents(ledgerAmount) - toCents(statementAmount));
}

export interface ReconciliationSummary {
  total: number;
  matched: number;
  unmatched: number;
  amountDiscrepancies: number;
  timingDifferences: number;
  needsReview: number;
  totalVarianceAbs: number;
}

export function computeReconciliationSummary(
  records: ReconciliationRecord[]
): ReconciliationSummary {
  let matched = 0;
  let unmatched = 0;
  let amountDiscrepancies = 0;
  let timingDifferences = 0;
  let needsReview = 0;
  let varianceCents = 0;

  for (const rec of records) {
    if (rec.discrepancyType === 'matched') matched += 1;
    if (rec.discrepancyType === 'unmatched') unmatched += 1;
    if (rec.discrepancyType === 'amount_discrepancy') amountDiscrepancies += 1;
    if (rec.discrepancyType === 'timing_difference') timingDifferences += 1;
    if (rec.reviewStatus === 'needs_review' || rec.reviewStatus === 'in_dispute') {
      needsReview += 1;
    }

    const diff = computeDiscrepancyAmount(rec.ledgerAmount, rec.statementAmount);
    if (isValidAmount(diff)) {
      varianceCents += Math.abs(toCents(diff));
    } else if (isValidAmount(rec.ledgerAmount) && rec.statementAmount === null) {
      varianceCents += Math.abs(toCents(rec.ledgerAmount));
    }
  }

  return {
    total: records.length,
    matched,
    unmatched,
    amountDiscrepancies,
    timingDifferences,
    needsReview,
    totalVarianceAbs: fromCents(varianceCents),
  };
}

/**
 * Computes percentage change between the last two values of a numeric series.
 * Returns null when comparison isn't mathematically meaningful.
 */
export function computePeriodDelta(current: number, previous: number): number | null {
  if (!Number.isFinite(current) || !Number.isFinite(previous) || previous === 0) {
    return null;
  }
  return Math.round(((current - previous) / Math.abs(previous)) * 1000) / 10;
}
