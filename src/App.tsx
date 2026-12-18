import { useMemo, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import {
  DEFAULT_SETTINGS,
  INITIAL_ACCOUNTS,
  INITIAL_INSIGHTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_RECONCILIATIONS,
  INITIAL_TRANSACTIONS,
} from './data/mockData';
import type {
  ActionStatus,
  IllustrativeInsight,
  NavSectionId,
  NotificationItem,
  PaymentStatus,
  ReconciliationRecord,
  Transaction,
  WorkspaceSettings,
} from './types/finops';
import {
  computeCategoryBreakdown,
  computeMonthlyAggregates,
} from './utils/calculations';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { ImportTransactionsModal } from './components/modals/ImportTransactionsModal';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { InsightsPage } from './pages/InsightsPage';
import { OverviewPage } from './pages/OverviewPage';
import { ReconciliationPage } from './pages/ReconciliationPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { TransactionsPage } from './pages/TransactionsPage';

export function App() {
  const [activeSection, setActiveSection] = useState<NavSectionId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);

  const [accounts] = useState(INITIAL_ACCOUNTS);
  const [selectedAccountId, setSelectedAccountId] = useState(INITIAL_ACCOUNTS[0]!.id);
  const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS);
  const [reconciliations, setReconciliations] =
    useState<ReconciliationRecord[]>(INITIAL_RECONCILIATIONS);
  const [insights, setInsights] = useState<IllustrativeInsight[]>(INITIAL_INSIGHTS);
  const [notifications, setNotifications] =
    useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [settings, setSettings] = useState<WorkspaceSettings>(DEFAULT_SETTINGS);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryMonthFilter, setCategoryMonthFilter] = useState('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToastMessage(msg);
  };

  const aggregates = useMemo(() => computeMonthlyAggregates(transactions), [transactions]);

  const availableMonths = useMemo(
    () =>
      aggregates.map((m) => ({
        key: m.monthKey,
        label: m.monthKey,
      })),
    [aggregates]
  );

  const categories = useMemo(
    () => computeCategoryBreakdown(transactions, categoryMonthFilter),
    [transactions, categoryMonthFilter]
  );

  const flaggedCount = useMemo(
    () => transactions.filter((t) => t.status === 'flagged').length,
    [transactions]
  );

  const needsReviewCount = useMemo(
    () =>
      reconciliations.filter(
        (r) => r.reviewStatus === 'needs_review' || r.reviewStatus === 'in_dispute'
      ).length,
    [reconciliations]
  );

  const handleImportTransactions = (newRows: Transaction[]) => {
    setTransactions((prev) => [...newRows, ...prev]);
    notify(`Imported ${newRows.length} transaction${newRows.length === 1 ? '' : 's'} into ledger.`);
  };

  const handleUpdateTransactionStatus = (txId: string, status: PaymentStatus) => {
    setTransactions((prev) =>
      prev.map((tx) => (tx.id === txId ? { ...tx, status } : tx))
    );
    notify(`Transaction status updated to ${status}.`);
  };

  const handleUpdateReconciliation = (
    id: string,
    updates: Partial<
      Pick<ReconciliationRecord, 'reviewStatus' | 'discrepancyType' | 'resolutionNote'>
    >
  ) => {
    setReconciliations((prev) =>
      prev.map((rec) => (rec.id === id ? { ...rec, ...updates } : rec))
    );
    notify('Reconciliation record updated.');
  };

  const handleUpdateInsightStatus = (id: string, status: ActionStatus) => {
    setInsights((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status } : item))
    );
    notify(`Insight marked as ${status}.`);
  };

  const handleExportQuickSummary = () => {
    setActiveSection('reports');
    notify('Opened Financial Reports for export.');
  };

  const handleResetSampleData = () => {
    setTransactions(INITIAL_TRANSACTIONS);
    setReconciliations(INITIAL_RECONCILIATIONS);
    setInsights(INITIAL_INSIGHTS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setSettings(DEFAULT_SETTINGS);
    setSearchQuery('');
    setCategoryMonthFilter('all');
    notify('Sample dataset restored.');
  };

  const handleClearTransactions = () => {
    setTransactions([]);
    setReconciliations([]);
    notify('Ledger entries cleared.');
  };

  return (
    <div className="min-h-screen bg-[#E9E8E3] p-0 sm:p-3 lg:p-5">
      <div className="mx-auto flex min-h-[calc(100vh-2.5rem)] max-w-[1440px] overflow-hidden border border-[#DFDDD5] bg-[#F6F5F1] shadow-card sm:rounded-[24px]">
        <Sidebar
          activeSection={activeSection}
          onSelectSection={setActiveSection}
          globalSearch={searchQuery}
          onGlobalSearchChange={setSearchQuery}
          onOpenImport={() => setImportModalOpen(true)}
          onExportSummary={handleExportQuickSummary}
          flaggedCount={flaggedCount}
          needsReviewCount={needsReviewCount}
          transactionCount={transactions.length}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <TopBar
            activeSection={activeSection}
            settings={settings}
            globalSearch={searchQuery}
            onGlobalSearchChange={(val) => {
              setSearchQuery(val);
            }}
            onNavigate={setActiveSection}
            onOpenImport={() => setImportModalOpen(true)}
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            notifications={notifications}
            onMarkNotificationRead={(id) =>
              setNotifications((prev) =>
                prev.map((n) => (n.id === id ? { ...n, read: true } : n))
              )
            }
            onMarkAllRead={() =>
              setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
            }
          />

          <main className="flex-1 overflow-y-auto px-5 py-6 sm:px-7">
            {activeSection === 'overview' && (
              <OverviewPage
                accounts={accounts}
                selectedAccountId={selectedAccountId}
                onSelectAccount={setSelectedAccountId}
                transactions={transactions}
                reconciliations={reconciliations}
                aggregates={aggregates}
                categories={categories}
                categoryMonthFilter={categoryMonthFilter}
                availableMonths={availableMonths}
                onCategoryMonthChange={setCategoryMonthFilter}
                insights={insights}
                settings={settings}
                onNavigate={setActiveSection}
                onOpenImport={() => setImportModalOpen(true)}
              />
            )}

            {activeSection === 'transactions' && (
              <TransactionsPage
                transactions={transactions}
                accounts={accounts}
                settings={settings}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onOpenImport={() => setImportModalOpen(true)}
                onUpdateTransactionStatus={handleUpdateTransactionStatus}
              />
            )}

            {activeSection === 'reconciliation' && (
              <ReconciliationPage
                records={reconciliations}
                settings={settings}
                onUpdateRecord={handleUpdateReconciliation}
              />
            )}

            {activeSection === 'analytics' && (
              <AnalyticsPage
                transactions={transactions}
                aggregates={aggregates}
                availableMonths={availableMonths}
                settings={settings}
              />
            )}

            {activeSection === 'insights' && (
              <InsightsPage
                insights={insights}
                onUpdateInsightStatus={handleUpdateInsightStatus}
                onInspectTransaction={(term, section) => {
                  setSearchQuery(term);
                  setActiveSection(section);
                }}
              />
            )}

            {activeSection === 'reports' && (
              <ReportsPage
                accounts={accounts}
                transactions={transactions}
                reconciliations={reconciliations}
                aggregates={aggregates}
                settings={settings}
                onNotify={notify}
              />
            )}

            {activeSection === 'settings' && (
              <SettingsPage
                settings={settings}
                onSaveSettings={(next) => {
                  setSettings(next);
                  notify('Workspace settings saved.');
                }}
                onResetSampleData={handleResetSampleData}
                onClearTransactions={handleClearTransactions}
              />
            )}
          </main>
        </div>
      </div>

      {/* Action Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 rounded-full border border-[#2A2926] bg-[#2A2926] px-4 py-2 text-xs font-medium text-[#FAF9F6] shadow-card"
        >
          <CheckCircle2 className="h-3.5 w-3.5 text-[#9EA88D]" />
          <span>{toastMessage}</span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            aria-label="Dismiss notification"
            className="ml-1 rounded-full p-0.5 text-[#FAF9F6]/70 hover:text-[#FAF9F6]"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      <ImportTransactionsModal
        isOpen={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        accounts={accounts}
        currency={settings.currency}
        onImportTransactions={handleImportTransactions}
      />
    </div>
  );
}

export default App;
