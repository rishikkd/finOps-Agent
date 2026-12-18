import React, { useState } from 'react';
import { Bell, Menu, Plus, Search, UserCheck } from 'lucide-react';
import type { NavSectionId, NotificationItem, WorkspaceSettings } from '../../types/finops';
import { formatHeaderDate } from '../../utils/formatters';
import { PillButton } from '../ui/Primitives';

interface TopBarProps {
  activeSection: NavSectionId;
  settings: WorkspaceSettings;
  globalSearch: string;
  onGlobalSearchChange: (val: string) => void;
  onNavigate: (section: NavSectionId) => void;
  onOpenImport: () => void;
  onOpenMobileMenu: () => void;
  notifications: NotificationItem[];
  onMarkNotificationRead: (id: string) => void;
  onMarkAllRead: () => void;
}

const SECTION_HEADINGS: Record<NavSectionId, string> = {
  overview: 'Good Afternoon',
  transactions: 'Transactions Ledger',
  reconciliation: 'Payment Reconciliation',
  analytics: 'Financial Analytics',
  insights: 'AI Insights',
  reports: 'Financial Reports',
  settings: 'Workspace Settings',
};

export function TopBar({
  activeSection,
  settings,
  globalSearch,
  onGlobalSearchChange,
  onNavigate,
  onOpenImport,
  onOpenMobileMenu,
  notifications,
  onMarkNotificationRead,
  onMarkAllRead,
}: TopBarProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const firstName = settings.operatorName.split(' ')[0] || 'Claire';
  const headingText =
    activeSection === 'overview'
      ? `${SECTION_HEADINGS.overview}, ${firstName}`
      : SECTION_HEADINGS[activeSection];

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && globalSearch.trim()) {
      onNavigate('transactions');
    }
  };

  return (
    <header className="relative z-30 flex flex-wrap items-center justify-between gap-4 border-b border-[#E7E5DE] bg-[#F6F5F1] px-5 py-4 sm:px-7">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E0D8] bg-[#FAF9F6] text-[#2A2926] transition-colors hover:bg-[#EEEDE8] lg:hidden"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div>
          <h1 className="text-[20px] font-medium tracking-[-0.02em] text-[#1D1C1A] sm:text-[22px]">
            {headingText}
          </h1>
          <p className="text-[12px] text-[#76736C]">
            {formatHeaderDate(new Date(2026, 11, 16))} · {settings.organizationName}
          </p>
        </div>
      </div>

      {/* Right controls: Top Search, Action Pills, Notifications, Profile */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative hidden md:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#76736C]" />
          <input
            type="search"
            value={globalSearch}
            onChange={(e) => onGlobalSearchChange(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            placeholder="Search transactions..."
            aria-label="Top navigation search"
            className="w-48 rounded-full border border-[#E2E0D8] bg-[#FAF9F6] py-1.5 pl-8 pr-3 text-xs text-[#1D1C1A] placeholder-[#9A968E] focus:w-60 focus:border-[#2A2926] focus:outline-none transition-all"
          />
        </div>

        <PillButton variant="primary" size="md" onClick={onOpenImport}>
          <Plus className="h-3.5 w-3.5" />
          Import Data
        </PillButton>

        <PillButton
          variant="secondary"
          size="md"
          onClick={() => onNavigate('reports')}
          className="hidden sm:inline-flex"
        >
          Generate Report
        </PillButton>

        {/* Notifications dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            aria-label="Toggle notifications"
            className="relative flex h-9 w-9 items-center justify-center rounded-full border border-[#E2E0D8] bg-[#FAF9F6] text-[#3D3B37] transition-colors hover:bg-[#EEEDE8]"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span
                aria-label={`${unreadCount} unread notifications`}
                className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#B45B49]"
              />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-[#E2E0D8] bg-[#FAF9F6] p-3 shadow-card">
              <div className="flex items-center justify-between border-b border-[#ECEAE4] pb-2">
                <span className="text-xs font-semibold text-[#1D1C1A]">Notifications</span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="text-[11px] font-medium text-[#58554F] hover:text-[#1D1C1A]"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="mt-2 max-h-64 space-y-1.5 overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="py-4 text-center text-xs text-[#76736C]">No notifications.</p>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        onMarkNotificationRead(n.id);
                        onNavigate(n.targetSection);
                        setNotifOpen(false);
                      }}
                      className={`w-full rounded-xl p-2.5 text-left transition-colors hover:bg-[#F0EFEA] ${
                        !n.read ? 'bg-[#F5F3EC]' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-medium text-[#1D1C1A]">{n.title}</p>
                        {!n.read && (
                          <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B45B49]" />
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#58554F]">{n.detail}</p>
                      <p className="mt-1 text-[10px] text-[#9A968E]">{n.timestamp}</p>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            aria-label="Open user profile"
            className="flex h-9 items-center gap-2 rounded-full border border-[#E2E0D8] bg-[#FAF9F6] pl-1 pr-2.5 transition-colors hover:bg-[#EEEDE8]"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2A2926] text-[11px] font-medium text-[#FAF9F6]">
              {settings.operatorName
                .split(' ')
                .map((part) => part[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </span>
            <span className="hidden text-xs font-medium text-[#1D1C1A] sm:inline">
              {firstName}
            </span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#E2E0D8] bg-[#FAF9F6] p-3.5 shadow-card">
              <div className="flex items-center gap-2.5 border-b border-[#ECEAE4] pb-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EFE9DA] text-[#6E5C38]">
                  <UserCheck className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#1D1C1A]">
                    {settings.operatorName}
                  </p>
                  <p className="truncate text-[11px] text-[#76736C]">{settings.operatorRole}</p>
                </div>
              </div>
              <div className="mt-2.5 space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('settings');
                    setProfileOpen(false);
                  }}
                  className="w-full rounded-xl px-2.5 py-1.5 text-left text-xs text-[#3D3B37] hover:bg-[#F0EFEA]"
                >
                  Workspace Settings
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('reports');
                    setProfileOpen(false);
                  }}
                  className="w-full rounded-xl px-2.5 py-1.5 text-left text-xs text-[#3D3B37] hover:bg-[#F0EFEA]"
                >
                  Export Ledger Reports
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
