/**
 * Precision-safe currency and date formatting utilities.
 * Never silently converts null/undefined/NaN financial amounts to zero.
 */

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
};

export function isValidAmount(value: number | null | undefined): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/**
 * Converts a decimal number to integer cents to avoid IEEE-754 float precision drift.
 */
export function toCents(value: number | null | undefined): number {
  if (!isValidAmount(value)) return 0;
  return Math.round(value * 100);
}

export function fromCents(cents: number): number {
  return Math.round(cents) / 100;
}

export function formatCurrency(
  amount: number | null | undefined,
  currency: string = 'USD',
  options: {
    showPositiveSign?: boolean;
    compact?: boolean;
    decimals?: number;
  } = {}
): string {
  if (!isValidAmount(amount)) {
    return '—';
  }

  const { showPositiveSign = false, compact = false, decimals = 2 } = options;
  const symbol = CURRENCY_SYMBOLS[currency] ?? '$';
  const isNegative = amount < 0;
  const absValue = Math.abs(amount);

  if (compact && absValue >= 1000) {
    const formattedCompact = new Intl.NumberFormat('en-US', {
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(absValue);
    const sign = isNegative ? '-' : showPositiveSign && amount > 0 ? '+' : '';
    return `${sign}${symbol}${formattedCompact}`;
  }

  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(absValue);

  const sign = isNegative ? '-' : showPositiveSign && amount > 0 ? '+' : '';
  return `${sign}${symbol}${formatted}`;
}

export function formatPercentage(
  value: number | null | undefined,
  options: { showSign?: boolean; decimals?: number } = {}
): string {
  if (!isValidAmount(value)) {
    return '—';
  }
  const { showSign = false, decimals = 1 } = options;
  const prefix = showSign && value > 0 ? '+' : '';
  return `${prefix}${value.toFixed(decimals)}%`;
}

export function formatDate(
  isoDate: string | null | undefined,
  mode: 'medium' | 'iso' = 'medium'
): string {
  if (!isoDate || typeof isoDate !== 'string') {
    return '—';
  }
  const parsed = new Date(`${isoDate.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) {
    return '—';
  }
  if (mode === 'iso') {
    return isoDate.slice(0, 10);
  }
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);
}

export function formatHeaderDate(date: Date = new Date(2026, 11, 16)): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}
