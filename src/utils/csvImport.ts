import type {
  PaymentStatus,
  Transaction,
  TransactionCategory,
  TransactionType,
} from '../types/finops';

const ALLOWED_CATEGORIES: TransactionCategory[] = [
  'Cloud & Infrastructure',
  'Payroll & Operations',
  'Software & SaaS',
  'Vendor & Professional',
  'Travel & T&E',
  'Client Revenue',
  'Treasury Yield',
  'Other',
];

const ALLOWED_STATUSES: PaymentStatus[] = ['cleared', 'pending', 'flagged', 'failed'];

export interface CsvParseResult {
  validTransactions: Transaction[];
  errors: Array<{ line: number; message: string }>;
}

/**
 * Sanitizes text cell input by trimming whitespace and neutralizing formula injection prefixes.
 */
export function sanitizeCellText(raw: string): string {
  const trimmed = raw.trim().replace(/^["']|["']$/g, '');
  return trimmed.replace(/^[=+\-@]+(?=\s*[A-Za-z(])/, '');
}

function splitCsvLine(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function normalizeCategory(raw: string): TransactionCategory {
  const cleaned = sanitizeCellText(raw).toLowerCase();
  const match = ALLOWED_CATEGORIES.find((c) => c.toLowerCase() === cleaned);
  return match ?? 'Other';
}

function normalizeStatus(raw: string): PaymentStatus {
  const cleaned = sanitizeCellText(raw).toLowerCase();
  const match = ALLOWED_STATUSES.find((s) => s === cleaned);
  return match ?? 'pending';
}

/**
 * Parses CSV rows of format:
 * date,description,counterparty,category,amount,status
 * Validates ISO date format, non-empty description, and numeric finite amount.
 */
export function parseTransactionsCsv(
  csvText: string,
  defaultAccountId: string
): CsvParseResult {
  const trimmed = csvText.trim();
  if (!trimmed) {
    return {
      validTransactions: [],
      errors: [{ line: 1, message: 'CSV input is empty.' }],
    };
  }

  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const validTransactions: Transaction[] = [];
  const errors: Array<{ line: number; message: string }> = [];

  const firstCells = splitCsvLine(lines[0] ?? '').map((c) => c.toLowerCase());
  const hasHeader =
    firstCells.includes('date') ||
    firstCells.includes('description') ||
    firstCells.includes('amount');
  const startIndex = hasHeader ? 1 : 0;

  if (hasHeader && lines.length === 1) {
    return {
      validTransactions: [],
      errors: [{ line: 1, message: 'Header found, but no transaction rows provided.' }],
    };
  }

  for (let i = startIndex; i < lines.length; i += 1) {
    const lineNum = i + 1;
    const rawLine = lines[i] ?? '';
    const cells = splitCsvLine(rawLine);

    if (cells.length < 5) {
      errors.push({
        line: lineNum,
        message: 'Expected at least 5 columns: date, description, counterparty, category, amount.',
      });
      continue;
    }

    const rawDate = sanitizeCellText(cells[0] ?? '');
    const description = sanitizeCellText(cells[1] ?? '');
    const counterparty = sanitizeCellText(cells[2] ?? '') || 'Unspecified Counterparty';
    const category = normalizeCategory(cells[3] ?? 'Other');
    const rawAmountStr = sanitizeCellText(cells[4] ?? '').replace(/[$,\s]/g, '');
    const status = normalizeStatus(cells[5] ?? 'cleared');

    if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate) || Number.isNaN(new Date(`${rawDate}T00:00:00`).getTime())) {
      errors.push({
        line: lineNum,
        message: `Invalid date "${rawDate}". Expected YYYY-MM-DD.`,
      });
      continue;
    }

    if (!description) {
      errors.push({
        line: lineNum,
        message: 'Description is required.',
      });
      continue;
    }

    const parsedAmount = Number(rawAmountStr);
    if (!rawAmountStr || !Number.isFinite(parsedAmount) || parsedAmount === 0) {
      errors.push({
        line: lineNum,
        message: `Invalid amount "${cells[4] ?? ''}". Must be a non-zero number.`,
      });
      continue;
    }

    const type: TransactionType = parsedAmount >= 0 ? 'income' : 'expense';
    const roundedAmount = Math.round(parsedAmount * 100) / 100;

    validTransactions.push({
      id: `tx-imp-${Date.now()}-${i}`,
      date: rawDate,
      description,
      counterparty,
      category,
      accountId: defaultAccountId,
      type,
      amount: roundedAmount,
      status,
      reference: `IMP-${String(1000 + i)}`,
      notes: 'Imported via CSV batch',
    });
  }

  return { validTransactions, errors };
}
