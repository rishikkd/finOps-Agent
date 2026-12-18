import { describe, expect, it } from 'vitest';
import type { FinancialAccount, ReconciliationRecord, Transaction } from '../../types/finops';
import {
  computeAccountBalance,
  computeCategoryBreakdown,
  computeDiscrepancyAmount,
  computeMonthlyAggregates,
  computeOverviewMetrics,
  computePeriodDelta,
  computeReconciliationSummary,
} from '../calculations';
import { parseTransactionsCsv, sanitizeCellText } from '../csvImport';
import { formatCurrency, formatDate, formatPercentage } from '../formatters';

describe('formatters', () => {
  it('formats positive, negative, and unavailable amounts distinctly', () => {
    expect(formatCurrency(1250.5, 'USD')).toBe('$1,250.50');
    expect(formatCurrency(1250.5, 'USD', { showPositiveSign: true })).toBe('+$1,250.50');
    expect(formatCurrency(-420.1, 'USD')).toBe('-$420.10');
    expect(formatCurrency(null, 'USD')).toBe('—');
    expect(formatCurrency(undefined, 'USD')).toBe('—');
    expect(formatCurrency(Number.NaN, 'USD')).toBe('—');
  });

  it('formats percentages and dates safely', () => {
    expect(formatPercentage(83.333, { showSign: true })).toBe('+83.3%');
    expect(formatPercentage(null)).toBe('—');
    expect(formatDate('2026-12-16', 'iso')).toBe('2026-12-16');
    expect(formatDate(null)).toBe('—');
    expect(formatDate('invalid')).toBe('—');
  });
});

describe('financial calculations', () => {
  const sampleAccounts: FinancialAccount[] = [
    {
      id: 'acc-1',
      name: 'Operating',
      mask: '•••• 1111',
      institution: 'Mercury',
      type: 'Operating',
      currency: 'USD',
      openingBalance: 1000.1,
      monthlyLimit: 5000,
      theme: 'champagne',
    },
    {
      id: 'acc-missing',
      name: 'Unlinked',
      mask: '•••• 0000',
      institution: 'Pending',
      type: 'Treasury',
      currency: 'USD',
      openingBalance: null,
      monthlyLimit: null,
      theme: 'stone',
    },
  ];

  const sampleTransactions: Transaction[] = [
    {
      id: 't1',
      date: '2026-11-10',
      description: 'Client Invoice',
      counterparty: 'Acme',
      category: 'Client Revenue',
      accountId: 'acc-1',
      type: 'income',
      amount: 500.2,
      status: 'cleared',
      reference: 'REF-1',
    },
    {
      id: 't2',
      date: '2026-12-05',
      description: 'Cloud Hosting',
      counterparty: 'AWS',
      category: 'Cloud & Infrastructure',
      accountId: 'acc-1',
      type: 'expense',
      amount: -100.1,
      status: 'cleared',
      reference: 'REF-2',
    },
    {
      id: 't3',
      date: '2026-12-06',
      description: 'Failed Wire',
      counterparty: 'Test',
      category: 'Other',
      accountId: 'acc-1',
      type: 'expense',
      amount: -999,
      status: 'failed',
      reference: 'REF-3',
    },
    {
      id: 't4',
      date: '2026-12-07',
      description: 'Missing amount entry',
      counterparty: 'Pending Feed',
      category: 'Other',
      accountId: 'acc-1',
      type: 'expense',
      amount: null,
      status: 'pending',
      reference: 'REF-4',
    },
  ];

  it('calculates decimal-accurate account balance and ignores failed or null amounts', () => {
    // 1000.10 + 500.20 - 100.10 = 1400.20 (no IEEE-754 drift)
    expect(computeAccountBalance(sampleAccounts[0]!, sampleTransactions)).toBe(1400.2);
    expect(computeAccountBalance(sampleAccounts[1]!, sampleTransactions)).toBeNull();
  });

  it('computes overview metrics and returns null for empty datasets', () => {
    const recs: ReconciliationRecord[] = [
      {
        id: 'r1',
        transactionId: 't1',
        ledgerDate: '2026-11-10',
        statementDate: '2026-11-10',
        description: 'Client Invoice',
        counterparty: 'Acme',
        accountId: 'acc-1',
        ledgerAmount: 500.2,
        statementAmount: 500.2,
        discrepancyType: 'matched',
        reviewStatus: 'approved',
      },
      {
        id: 'r2',
        transactionId: 't2',
        ledgerDate: '2026-12-05',
        statementDate: '2026-12-06',
        description: 'Cloud Hosting',
        counterparty: 'AWS',
        accountId: 'acc-1',
        ledgerAmount: -100.1,
        statementAmount: -105.1,
        discrepancyType: 'amount_discrepancy',
        reviewStatus: 'needs_review',
      },
    ];

    const metrics = computeOverviewMetrics(sampleAccounts, sampleTransactions, recs);
    expect(metrics.totalBalance).toBe(1400.2);
    expect(metrics.totalIncome).toBe(500.2);
    expect(metrics.totalExpenses).toBe(100.1);
    expect(metrics.netCashflow).toBe(400.1);
    expect(metrics.reconciliationRate).toBe(50);
    expect(metrics.unavailableAmountCount).toBe(1);

    const emptyMetrics = computeOverviewMetrics([], [], []);
    expect(emptyMetrics.totalBalance).toBeNull();
    expect(emptyMetrics.totalIncome).toBeNull();
    expect(emptyMetrics.totalExpenses).toBeNull();
    expect(emptyMetrics.reconciliationRate).toBeNull();
  });

  it('computes monthly aggregates and category breakdown accurately', () => {
    const months = computeMonthlyAggregates(sampleTransactions);
    expect(months).toHaveLength(2);
    expect(months[0]).toMatchObject({ monthKey: '2026-11', income: 500.2, expenses: 0 });
    expect(months[1]).toMatchObject({ monthKey: '2026-12', income: 0, expenses: 100.1 });

    const categories = computeCategoryBreakdown(sampleTransactions, 'all');
    expect(categories).toHaveLength(1);
    expect(categories[0]).toMatchObject({
      category: 'Cloud & Infrastructure',
      amount: 100.1,
      percentage: 100,
    });
  });

  it('computes reconciliation discrepancy variance and summary', () => {
    expect(computeDiscrepancyAmount(-8940.5, -9125.0)).toBe(184.5);
    expect(computeDiscrepancyAmount(-950.0, null)).toBeNull();

    const summary = computeReconciliationSummary([
      {
        id: 'r1',
        transactionId: 't1',
        ledgerDate: '2026-12-01',
        statementDate: null,
        description: 'Hold',
        counterparty: 'Corp',
        accountId: 'acc-1',
        ledgerAmount: -950,
        statementAmount: null,
        discrepancyType: 'unmatched',
        reviewStatus: 'in_dispute',
      },
    ]);
    expect(summary.unmatched).toBe(1);
    expect(summary.needsReview).toBe(1);
    expect(summary.totalVarianceAbs).toBe(950);
    expect(computePeriodDelta(120, 100)).toBe(20);
    expect(computePeriodDelta(100, 0)).toBeNull();
  });
});

describe('csvImport', () => {
  it('parses valid rows, rejects invalid rows, and sanitizes formula prefixes', () => {
    expect(sanitizeCellText('=SUM(A1)')).toBe('SUM(A1)');

    const csv = `date,description,counterparty,category,amount,status
2026-12-16,Valid Deposit,Client A,Client Revenue,2500.00,cleared
bad-date,Broken Row,Vendor,Other,-100,pending
2026-12-16,Zero Amount,Vendor,Other,0,cleared`;

    const result = parseTransactionsCsv(csv, 'acc-operating');
    expect(result.validTransactions).toHaveLength(1);
    expect(result.validTransactions[0]?.amount).toBe(2500);
    expect(result.validTransactions[0]?.type).toBe('income');
    expect(result.errors).toHaveLength(2);
  });

  it('handles empty CSV safely', () => {
    const result = parseTransactionsCsv('   ', 'acc-operating');
    expect(result.validTransactions).toHaveLength(0);
    expect(result.errors).toHaveLength(1);
  });
});
