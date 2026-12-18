export type NavSectionId =
  | 'overview'
  | 'transactions'
  | 'reconciliation'
  | 'analytics'
  | 'insights'
  | 'reports'
  | 'settings';

export type TransactionType = 'income' | 'expense';

export type PaymentStatus = 'cleared' | 'pending' | 'flagged' | 'failed';

export type TransactionCategory =
  | 'Cloud & Infrastructure'
  | 'Payroll & Operations'
  | 'Software & SaaS'
  | 'Vendor & Professional'
  | 'Travel & T&E'
  | 'Client Revenue'
  | 'Treasury Yield'
  | 'Other';

export interface FinancialAccount {
  id: string;
  name: string;
  mask: string;
  institution: string;
  type: 'Operating' | 'Treasury' | 'Corporate Card';
  currency: string;
  openingBalance: number | null;
  monthlyLimit: number | null;
  theme: 'champagne' | 'stone' | 'olive';
}

export interface Transaction {
  id: string;
  date: string; // ISO YYYY-MM-DD
  description: string;
  counterparty: string;
  category: TransactionCategory;
  accountId: string;
  type: TransactionType;
  /** Signed or magnitude; when stored, income > 0, expense < 0, null = unavailable */
  amount: number | null;
  status: PaymentStatus;
  reference: string;
  notes?: string;
}

export type DiscrepancyType =
  | 'matched'
  | 'unmatched'
  | 'amount_discrepancy'
  | 'timing_difference';

export type ReviewStatus = 'approved' | 'needs_review' | 'in_dispute' | 'resolved';

export interface ReconciliationRecord {
  id: string;
  transactionId: string;
  ledgerDate: string;
  statementDate: string | null;
  description: string;
  counterparty: string;
  accountId: string;
  ledgerAmount: number | null;
  statementAmount: number | null;
  discrepancyType: DiscrepancyType;
  reviewStatus: ReviewStatus;
  resolutionNote?: string;
}

export type InsightSeverity = 'attention' | 'observation' | 'opportunity';
export type ActionStatus = 'pending' | 'applied' | 'dismissed';

export interface IllustrativeInsight {
  id: string;
  category: 'observation' | 'anomaly' | 'pattern' | 'action';
  severity: InsightSeverity;
  title: string;
  summary: string;
  metricLabel?: string;
  metricValue?: string;
  relatedTransactionId?: string;
  suggestedAction: string;
  status: ActionStatus;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  read: boolean;
  targetSection: NavSectionId;
}

export interface WorkspaceSettings {
  organizationName: string;
  operatorName: string;
  operatorRole: string;
  currency: 'USD' | 'EUR' | 'GBP';
  fiscalYearStart: string;
  reconciliationTolerance: number;
  dateFormat: 'medium' | 'iso';
  flagHighValueThreshold: number;
  alertsEnabled: {
    unmatchedTransactions: boolean;
    highValueExpenses: boolean;
    timingDifferences: boolean;
    weeklySummary: boolean;
  };
}

export interface MonthlyAggregate {
  monthKey: string; // YYYY-MM
  label: string; // e.g. Jul
  income: number;
  expenses: number;
  net: number;
  transactionCount: number;
}

export interface CategoryBreakdownItem {
  category: TransactionCategory;
  amount: number;
  percentage: number;
  transactionCount: number;
}
