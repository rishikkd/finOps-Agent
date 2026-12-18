import { Check, RefreshCw } from 'lucide-react';
import type { FinancialAccount, Transaction } from '../../types/finops';
import { computeAccountBalance } from '../../utils/calculations';
import { formatCurrency } from '../../utils/formatters';
import { PillButton, SurfaceCard } from '../ui/Primitives';

interface AccountShowcaseCardProps {
  accounts: FinancialAccount[];
  selectedAccountId: string;
  onSelectAccount: (accountId: string) => void;
  transactions: Transaction[];
  currency: string;
  onInspectLedger: () => void;
}

const THEME_STYLES: Record<
  FinancialAccount['theme'],
  { surface: string; border: string; accent: string; swatch: string }
> = {
  champagne: {
    surface: 'linear-gradient(135deg, #FBF8F1 0%, #EFE6D2 52%, #E3D6BA 100%)',
    border: '#DDD1B8',
    accent: '#6E5C38',
    swatch: '#E3D6BA',
  },
  stone: {
    surface: 'linear-gradient(135deg, #F9F9F7 0%, #ECEAE3 55%, #DEDBD2 100%)',
    border: '#D5D2C8',
    accent: '#4A4843',
    swatch: '#D8D5CC',
  },
  olive: {
    surface: 'linear-gradient(135deg, #F5F7F1 0%, #E5EADC 55%, #D3DBC6 100%)',
    border: '#C7D1B8',
    accent: '#4D593D',
    swatch: '#C9D2BA',
  },
};

export function AccountShowcaseCard({
  accounts,
  selectedAccountId,
  onSelectAccount,
  transactions,
  currency,
  onInspectLedger,
}: AccountShowcaseCardProps) {
  if (accounts.length === 0) {
    return null;
  }

  const activeIdx = Math.max(
    0,
    accounts.findIndex((a) => a.id === selectedAccountId)
  );
  const activeAccount = accounts[activeIdx]!;
  const activeBalance = computeAccountBalance(activeAccount, transactions);
  const activeStyle = THEME_STYLES[activeAccount.theme];

  const handleCycle = () => {
    const nextIdx = (activeIdx + 1) % accounts.length;
    const nextAcc = accounts[nextIdx];
    if (nextAcc) {
      onSelectAccount(nextAcc.id);
    }
  };

  return (
    <SurfaceCard className="flex h-full flex-col justify-between p-5">
      <div className="text-center">
        <p className="text-[11px] uppercase tracking-[0.08em] text-[#76736C]">
          {activeAccount.type} Account
        </p>
        <h3 className="mt-0.5 text-[20px] font-medium tracking-tight text-[#1D1C1A]">
          {activeAccount.name}
        </h3>
        <p className="mt-0.5 text-[13px] text-[#58554F] tabular-nums">
          <span className="font-medium text-[#1D1C1A]">
            {formatCurrency(activeBalance, currency)}
          </span>{' '}
          <span className="text-[11px] text-[#76736C]">
            / {formatCurrency(activeAccount.monthlyLimit, currency, { decimals: 0 })} cap
          </span>
        </p>
      </div>

      {/* Layered Treasury Card Stack echoing the Juice Lab centerpiece */}
      <div className="relative mx-auto my-6 flex h-56 w-full max-w-[270px] items-center justify-center">
        {/* Back left depth card */}
        <div
          aria-hidden="true"
          className="absolute left-1 top-5 h-44 w-48 rounded-2xl border border-[#DFDDD5] bg-[#F2F1EC] opacity-80 transition-transform duration-300"
        />
        {/* Back right depth card */}
        <div
          aria-hidden="true"
          className="absolute right-1 top-5 h-44 w-48 rounded-2xl border border-[#DFDDD5] bg-[#E8E6DF] opacity-80 transition-transform duration-300"
        />
        {/* Active foreground luxury card */}
        <div
          className="relative z-10 flex h-52 w-48 flex-col justify-between rounded-2xl border p-4 shadow-card transition-all duration-300"
          style={{
            background: activeStyle.surface,
            borderColor: activeStyle.border,
          }}
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-wider text-[#58554F]">
                FinOps Ledger
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-[#1D1C1A]">
                {activeAccount.institution}
              </p>
            </div>
            <span className="rounded-full border border-[#1D1C1A]/15 bg-[#FAF9F6]/70 px-2 py-0.5 text-[9px] font-medium text-[#1D1C1A]">
              Synced
            </span>
          </div>

          {/* Subtle metallic chip mark */}
          <div className="my-auto flex items-center justify-between">
            <div className="h-6 w-8 rounded-md border border-[#B8A57E]/50 bg-[#FAF9F6]/60" />
            <span className="text-[11px] font-medium text-[#58554F] tabular-nums">
              {formatCurrency(activeBalance, currency, { compact: true })}
            </span>
          </div>

          <div className="flex items-end justify-between">
            <span className="text-[11px] font-medium tracking-wide text-[#3D3B37] tabular-nums">
              {activeAccount.mask}
            </span>
            <span
              className="text-[11px] font-semibold tracking-tight"
              style={{ color: activeStyle.accent }}
            >
              {activeAccount.currency}
            </span>
          </div>
        </div>
      </div>

      {/* Swatch selector + action controls */}
      <div className="space-y-4">
        <div className="flex items-center justify-center gap-2.5">
          {accounts.map((acc) => {
            const swatch = THEME_STYLES[acc.theme].swatch;
            const isSelected = acc.id === activeAccount.id;
            return (
              <button
                key={acc.id}
                type="button"
                onClick={() => onSelectAccount(acc.id)}
                aria-label={`Select ${acc.name}`}
                title={acc.name}
                className={`h-5 w-5 rounded-full border transition-transform ${
                  isSelected
                    ? 'scale-110 border-[#1D1C1A] ring-2 ring-[#1D1C1A]/15'
                    : 'border-[#C9C6BC] hover:scale-105'
                }`}
                style={{ backgroundColor: swatch }}
              />
            );
          })}
        </div>

        <div className="text-center">
          <p className="text-[12px] font-medium text-[#1D1C1A]">Select Treasury Account</p>
          <p className="mt-0.5 text-[11px] leading-relaxed text-[#76736C]">
            Cycle accounts to inspect balances, caps, and ledger entries.
          </p>
        </div>

        <div className="flex items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleCycle}
            aria-label="Cycle treasury account"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E2E0D8] bg-[#FAF9F6] text-[#3D3B37] transition-colors hover:bg-[#EEEDE8]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
          <PillButton variant="secondary" size="md" onClick={onInspectLedger}>
            Inspect {activeAccount.name.split(' ')[0]} Ledger
          </PillButton>
          <span
            title="Account verified"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#D6E6DA] bg-[#EFF5F0] text-[#3F6649]"
          >
            <Check className="h-3.5 w-3.5" />
          </span>
        </div>
      </div>
    </SurfaceCard>
  );
}
