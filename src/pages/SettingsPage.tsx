import React, { useState } from 'react';
import { RotateCcw, Save, Trash2 } from 'lucide-react';
import type { WorkspaceSettings } from '../types/finops';
import { PillButton, SurfaceCard } from '../components/ui/Primitives';

interface SettingsPageProps {
  settings: WorkspaceSettings;
  onSaveSettings: (next: WorkspaceSettings) => void;
  onResetSampleData: () => void;
  onClearTransactions: () => void;
}

export function SettingsPage({
  settings,
  onSaveSettings,
  onResetSampleData,
  onClearTransactions,
}: SettingsPageProps) {
  const [draft, setDraft] = useState<WorkspaceSettings>(settings);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!draft.organizationName.trim()) {
      setValidationError('Organization name cannot be empty.');
      return;
    }
    if (!draft.operatorName.trim()) {
      setValidationError('Operator name cannot be empty.');
      return;
    }
    if (!Number.isFinite(draft.reconciliationTolerance) || draft.reconciliationTolerance < 0) {
      setValidationError('Reconciliation tolerance must be 0 or greater.');
      return;
    }

    onSaveSettings({
      ...draft,
      organizationName: draft.organizationName.trim(),
      operatorName: draft.operatorName.trim(),
      operatorRole: draft.operatorRole.trim() || 'Finance Lead',
    });
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleSubmit} className="space-y-5">
        <SurfaceCard className="p-6">
          <div className="border-b border-[#ECEAE4] pb-3.5">
            <h2 className="text-base font-medium text-[#1D1C1A]">Organization & Profile</h2>
            <p className="text-xs text-[#76736C]">
              Configure display preferences and financial operations thresholds.
            </p>
          </div>

          {validationError && (
            <p className="mt-3 rounded-xl border border-[#EED8D3] bg-[#F9F0EE] px-3 py-2 text-xs text-[#994837]">
              {validationError}
            </p>
          )}

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block text-xs">
              <span className="font-medium text-[#3D3B37]">Organization Name</span>
              <input
                type="text"
                value={draft.organizationName}
                onChange={(e) => setDraft({ ...draft, organizationName: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#E2E0D8] bg-white px-3 py-2 text-xs text-[#1D1C1A] focus:border-[#2A2926] focus:outline-none"
              />
            </label>

            <label className="block text-xs">
              <span className="font-medium text-[#3D3B37]">Primary Operator</span>
              <input
                type="text"
                value={draft.operatorName}
                onChange={(e) => setDraft({ ...draft, operatorName: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[#E2E0D8] bg-white px-3 py-2 text-xs text-[#1D1C1A] focus:border-[#2A2926] focus:outline-none"
              />
            </label>

            <label className="block text-xs">
              <span className="font-medium text-[#3D3B37]">Reporting Currency</span>
              <select
                value={draft.currency}
                onChange={(e) =>
                  setDraft({ ...draft, currency: e.target.value as WorkspaceSettings['currency'] })
                }
                className="mt-1 w-full rounded-xl border border-[#E2E0D8] bg-white px-3 py-2 text-xs text-[#1D1C1A] focus:border-[#2A2926] focus:outline-none"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
              </select>
            </label>

            <label className="block text-xs">
              <span className="font-medium text-[#3D3B37]">Date Display Format</span>
              <select
                value={draft.dateFormat}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    dateFormat: e.target.value as WorkspaceSettings['dateFormat'],
                  })
                }
                className="mt-1 w-full rounded-xl border border-[#E2E0D8] bg-white px-3 py-2 text-xs text-[#1D1C1A] focus:border-[#2A2926] focus:outline-none"
              >
                <option value="medium">Medium (Dec 16, 2026)</option>
                <option value="iso">ISO (2026-12-16)</option>
              </select>
            </label>

            <label className="block text-xs">
              <span className="font-medium text-[#3D3B37]">
                Reconciliation Tolerance ({draft.currency})
              </span>
              <input
                type="number"
                step="0.01"
                min="0"
                value={draft.reconciliationTolerance}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    reconciliationTolerance: Number(e.target.value),
                  })
                }
                className="mt-1 w-full rounded-xl border border-[#E2E0D8] bg-white px-3 py-2 text-xs text-[#1D1C1A] tabular-nums focus:border-[#2A2926] focus:outline-none"
              />
            </label>

            <label className="block text-xs">
              <span className="font-medium text-[#3D3B37]">
                High-Value Alert Threshold ({draft.currency})
              </span>
              <input
                type="number"
                step="100"
                min="0"
                value={draft.flagHighValueThreshold}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    flagHighValueThreshold: Number(e.target.value),
                  })
                }
                className="mt-1 w-full rounded-xl border border-[#E2E0D8] bg-white px-3 py-2 text-xs text-[#1D1C1A] tabular-nums focus:border-[#2A2926] focus:outline-none"
              />
            </label>
          </div>

          {/* Alert Toggles */}
          <div className="mt-6 border-t border-[#ECEAE4] pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#76736C]">
              Monitoring Notifications
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {(
                [
                  { key: 'unmatchedTransactions', label: 'Alert on unmatched bank settlements' },
                  { key: 'highValueExpenses', label: 'Alert on high-value expense outflows' },
                  { key: 'timingDifferences', label: 'Track ACH clearing timing differences' },
                  { key: 'weeklySummary', label: 'Prepare weekly executive digest' },
                ] as const
              ).map((toggle) => (
                <label
                  key={toggle.key}
                  className="flex cursor-pointer items-center justify-between rounded-xl border border-[#E7E5DE] bg-[#F5F4F0] px-3.5 py-2.5 text-xs text-[#1D1C1A]"
                >
                  <span>{toggle.label}</span>
                  <input
                    type="checkbox"
                    checked={draft.alertsEnabled[toggle.key]}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        alertsEnabled: {
                          ...draft.alertsEnabled,
                          [toggle.key]: e.target.checked,
                        },
                      })
                    }
                    className="h-4 w-4 accent-[#2A2926]"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="mt-5 flex justify-end border-t border-[#ECEAE4] pt-4">
            <PillButton type="submit" variant="primary" size="md">
              <Save className="h-3.5 w-3.5" />
              Save Preferences
            </PillButton>
          </div>
        </SurfaceCard>
      </form>

      {/* Workspace Data Management */}
      <SurfaceCard className="p-6">
        <h2 className="text-base font-medium text-[#1D1C1A]">Sample Workspace Data</h2>
        <p className="mt-0.5 text-xs text-[#76736C]">
          Reset mock financial records or clear the ledger to verify empty states. Ready for future
          FastAPI backend connection.
        </p>

        <div className="mt-4 flex flex-wrap gap-2.5">
          <PillButton
            variant="secondary"
            size="md"
            onClick={() => {
              onResetSampleData();
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restore Sample Dataset
          </PillButton>

          <PillButton variant="secondary" size="md" onClick={onClearTransactions}>
            <Trash2 className="h-3.5 w-3.5 text-[#994837]" />
            Clear All Ledger Entries
          </PillButton>
        </div>
      </SurfaceCard>
    </div>
  );
}
