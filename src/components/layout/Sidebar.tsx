import React from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  BarChart3,
  Download,
  FileText,
  LayoutGrid,
  PanelLeftClose,
  Scale,
  Search,
  Settings,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type { NavSectionId } from '../../types/finops';

interface SidebarProps {
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
  globalSearch: string;
  onGlobalSearchChange: (value: string) => void;
  onOpenImport: () => void;
  onExportSummary: () => void;
  flaggedCount: number;
  needsReviewCount: number;
  transactionCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const PRIMARY_TILES: Array<{
  id: NavSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutGrid },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'reconciliation', label: 'Reconciliation', icon: Scale },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'insights', label: 'AI Insights', icon: Sparkles },
  { id: 'reports', label: 'Reports', icon: FileText },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  globalSearch,
  onGlobalSearchChange,
  onOpenImport,
  onExportSummary,
  flaggedCount,
  needsReviewCount,
  transactionCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleNav = (section: NavSectionId) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && globalSearch.trim()) {
      handleNav('transactions');
    }
  };

  const sidebarContent = (
    <aside className="flex h-full w-[256px] shrink-0 flex-col justify-between border-r border-[#E4E2DB] bg-[#F2F1EC] px-4 py-5">
      <div>
        {/* Brand wordmark — exact required text: FinOps Agent */}
        <div className="flex items-center justify-between px-1">
          <button
            type="button"
            onClick={() => handleNav('overview')}
            className="text-left focus:outline-none"
          >
            <span className="text-[18px] font-semibold tracking-[-0.03em] text-[#1D1C1A]">
              FinOps Agent
            </span>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#76736C] transition-colors hover:bg-[#E7E5DE] hover:text-[#1D1C1A] lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
          <span
            title="Compact Navigation"
            className="hidden h-7 w-7 items-center justify-center rounded-lg text-[#76736C] lg:flex"
          >
            <PanelLeftClose className="h-4 w-4" />
          </span>
        </div>

        {/* Sidebar Search */}
        <div className="mt-5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#76736C]" />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => onGlobalSearchChange(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              placeholder="Search..."
              aria-label="Sidebar search"
              className="w-full rounded-xl border border-[#E2E0D8] bg-[#FAF9F6] py-2 pl-8 pr-3 text-xs text-[#1D1C1A] placeholder-[#9A968E] focus:border-[#2A2926] focus:outline-none"
            />
          </div>
        </div>

        {/* 2-Column Compact Tile Grid matching Juice Lab reference */}
        <nav aria-label="Primary navigation" className="mt-4">
          <div className="grid grid-cols-2 gap-2.5">
            {PRIMARY_TILES.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex flex-col items-center justify-center gap-2 rounded-2xl border px-2 py-4 text-center transition-all ${
                    isActive
                      ? 'border-[#2A2926] bg-[#2A2926] text-[#FAF9F6] shadow-pill'
                      : 'border-[#E6E4DD] bg-[#FAF9F6] text-[#2A2926] hover:border-[#D4D1C7] hover:bg-[#EAE8E2]'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${
                      isActive ? 'text-[#FAF9F6]' : 'text-[#58554F]'
                    }`}
                  />
                  <span className="text-[11px] font-medium tracking-tight">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Secondary Utility Navigation & Settings */}
          <div className="mt-5 space-y-1 border-t border-[#E4E2DB] pt-4">
            <button
              type="button"
              onClick={() => handleNav('settings')}
              aria-current={activeSection === 'settings' ? 'page' : undefined}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium transition-colors ${
                activeSection === 'settings'
                  ? 'bg-[#2A2926] text-[#FAF9F6]'
                  : 'text-[#58554F] hover:bg-[#E7E5DE] hover:text-[#1D1C1A]'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Settings className="h-3.5 w-3.5" />
                Settings
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenImport();
                onCloseMobile();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#58554F] transition-colors hover:bg-[#E7E5DE] hover:text-[#1D1C1A]"
            >
              <Upload className="h-3.5 w-3.5" />
              Import Ledger CSV
            </button>

            <button
              type="button"
              onClick={() => handleNav('reconciliation')}
              className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-medium text-[#58554F] transition-colors hover:bg-[#E7E5DE] hover:text-[#1D1C1A]"
            >
              <span className="flex items-center gap-2.5">
                <AlertCircle className="h-3.5 w-3.5" />
                Review Queue
              </span>
              {needsReviewCount > 0 && (
                <span className="rounded-full bg-[#EFE9DA] px-2 py-0.5 text-[10px] font-medium text-[#6E5C38] tabular-nums">
                  {needsReviewCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                onExportSummary();
                onCloseMobile();
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#58554F] transition-colors hover:bg-[#E7E5DE] hover:text-[#1D1C1A]"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV Summary
            </button>
          </div>
        </nav>
      </div>

      {/* Bottom workspace sample ledger card */}
      <div className="mt-5 rounded-2xl border border-[#E2DFD6] bg-gradient-to-br from-[#FAF9F6] via-[#F4EFE3] to-[#EAE2D0] p-3.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-tight text-[#1D1C1A]">
            Sample Ledger
          </span>
          <span className="rounded-full border border-[#D4C8AE] bg-[#FAF9F6]/80 px-2 py-0.5 text-[9px] font-medium text-[#6E5C38]">
            Frontend Demo
          </span>
        </div>
        <p className="mt-1.5 text-[11px] leading-relaxed text-[#58554F]">
          {transactionCount} records · {flaggedCount} flagged for review. Illustrative mock data only.
        </p>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden lg:block">{sidebarContent}</div>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-[#1D1C1A]/25 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
