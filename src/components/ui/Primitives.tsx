import React from 'react';
import { Inbox } from 'lucide-react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export function SurfaceCard({ children, className = '' }: CardProps) {
  return (
    <div
      className={`rounded-2xl border border-[#E5E3DC] bg-[#FAF9F6] shadow-subtle transition-colors ${className}`}
    >
      {children}
    </div>
  );
}

type BadgeTone = 'neutral' | 'sage' | 'terracotta' | 'champagne' | 'charcoal';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: 'bg-[#EEEDE8] text-[#58554F] border-[#E2E0D8]',
  sage: 'bg-[#EFF5F0] text-[#3F6649] border-[#D6E6DA]',
  terracotta: 'bg-[#F9F0EE] text-[#994837] border-[#EED8D3]',
  champagne: 'bg-[#F6F1E5] text-[#6E5C38] border-[#E6DBC2]',
  charcoal: 'bg-[#2A2926] text-[#FAF9F6] border-[#2A2926]',
};

export function StatusBadge({ label, tone = 'neutral' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-tight ${TONE_CLASSES[tone]}`}
    >
      {label}
    </span>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  icon,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#DFDDD5] bg-[#F5F4F0]/60 px-6 py-10 text-center">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E3DC] bg-[#FAF9F6] text-[#76736C]">
        {icon ?? <Inbox className="h-4 w-4" />}
      </div>
      <h4 className="text-sm font-medium text-[#1D1C1A]">{title}</h4>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-[#76736C]">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 rounded-full bg-[#2A2926] px-4 py-1.5 text-xs font-medium text-[#FAF9F6] transition-colors hover:bg-[#1D1C1A]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

interface PillButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md';
}

export function PillButton({
  variant = 'secondary',
  size = 'sm',
  className = '',
  children,
  ...props
}: PillButtonProps) {
  const variantClasses =
    variant === 'primary'
      ? 'bg-[#2A2926] text-[#FAF9F6] border-[#2A2926] hover:bg-[#1D1C1A]'
      : variant === 'secondary'
        ? 'bg-[#FAF9F6] text-[#1D1C1A] border-[#E2E0D8] hover:bg-[#F0EFEA]'
        : 'bg-transparent text-[#58554F] border-transparent hover:bg-[#EEEDE8] hover:text-[#1D1C1A]';

  const sizeClasses = size === 'md' ? 'px-4 py-2 text-xs' : 'px-3 py-1.5 text-[11px]';

  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-1.5 rounded-full border font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${variantClasses} ${sizeClasses} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
