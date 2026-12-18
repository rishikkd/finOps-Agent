import React, { useMemo, useState } from 'react';
import { Check, Scale, ShieldAlert } from 'lucide-react';
import type {
  DiscrepancyType,
  ReconciliationRecord,
  ReviewStatus,
  WorkspaceSettings,
} from '../types/finops';
import {
  computeDiscrepancyAmount,
  computeReconciliationSummary,
} from '../utils/calculations';
import { formatCurrency, formatDate, isValidAmount } from '../utils/formatters';
import { EmptyState, PillButton, StatusBadge, SurfaceCard } from '../components/ui/Primitives';

interface ReconciliationPageProps {
  records: ReconciliationRecord[];
  settings: WorkspaceSettings;
  onUpdateRecord: (
    id: string,
    updates: Partial<Pick<ReconciliationRecord, 'reviewStatus' | 'discrepancyType' | 'resolutionNote'>>
  ) => void;
}

const DISCREPANCY_LABELS: Record<DiscrepancyType, string> = {
  matched: 'Matched',
  unmatched: 'Unmatched',
  amount_discrepancy: 'Amount Discrepancy',
  timing_difference: 'Timing Difference',
};

const REVIEW_LABELS: Record<ReviewStatus, string> = {
  approved: 'Approved',
  needs_review: 'Needs Review',
  in_dispute: 'In Dispute',
  resolved: 'Resolved',
};

export function ReconciliationPage({
  records,
  settings,
  onUpdateRecord,
}: ReconciliationPageProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | DiscrepancyType>('all');
  const [reviewFilter, setReviewFilter] = useState<'all' | ReviewStatus>('all');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);

  const summary = useMemo(() => computeReconciliationSummary(records), [records]);

  const filtered = useMemo(() => {
    return records.filter((rec) => {
      if (typeFilter !== 'all' && rec.discrepancyType !== typeFilter) return false;
      if (reviewFilter !== 'all' && rec.reviewStatus !== reviewFilter) return false;
      return true;
    });
  }, [records, typeFilter, reviewFilter]);

  const discrepancyTone = (type: DiscrepancyType) => {
    if (type === 'matched') return 'sage';
    if (type === 'timing_difference') return 'champagne';
    return 'terracotta';
  };

  const reviewTone = (status: ReviewStatus) => {
    if (status === 'approved' || status === 'resolved') return 'sage';
    if (status === 'in_dispute') return 'terracotta';
    return 'champagne';
  };

  const handleSaveResolution = (rec: ReconciliationRecord) => {
    const note = (noteDrafts[rec.id] ?? rec.resolutionNote ?? '').trim();
    onUpdateRecord(rec.id, {
      reviewStatus: 'resolved',
      resolutionNote: note || 'Resolved after manual ledger verification.',
    });
    setEditingNoteId(null);
  };

  return (
    <div className="space-y-5">
      {/* Summary Metric Strip */}
      <SurfaceCard className="grid grid-cols-2 divide-y divide-[#E7E5DE] sm:grid-cols-3 sm:divide-x sm:divide-y-0 lg:grid-cols-5">
        <div className="p-4">
          <p className="text-[11px] text-[#76736C]">Matched</p>
          <p className="mt-1 text-xl font-medium text-[#3F6649] tabular-nums">{summary.matched}</p>
        </div>
        <div className="p-4">
          <p className="text-[11px] text-[#76736C]">Unmatched</p>
          <p className="mt-1 text-xl font-medium text-[#994837] tabular-nums">{summary.unmatched}</p>
        </div>
        <div className="p-4">
          <p className="text-[11px] text-[#76736C]">Amount Discrepancies</p>
          <p className="mt-1 text-xl font-medium text-[#1D1C1A] tabular-nums">
            {summary.amountDiscrepancies}
          </p>
        </div>
        <div className="p-4">
          <p className="text-[11px] text-[#76736C]">Timing Differences</p>
          <p className="mt-1 text-xl font-medium text-[#6E5C38] tabular-nums">
            {summary.timingDifferences}
          </p>
        </div>
        <div className="p-4">
          <p className="text-[11px] text-[#76736C]">Open Variance</p>
          <p className="mt-1 text-xl font-medium text-[#1D1C1A] tabular-nums">
            {formatCurrency(
              records.length > 0 ? summary.totalVarianceAbs : null,
              settings.currency
            )}
          </p>
        </div>
      </SurfaceCard>

      {/* Filter Toolbar */}
      <SurfaceCard className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', 'matched', 'unmatched', 'amount_discrepancy', 'timing_difference'] as const).map(
            (type) => (
              <PillButton
                key={type}
                variant={typeFilter === type ? 'primary' : 'secondary'}
                onClick={() => setTypeFilter(type)}
              >
                {type === 'all' ? 'All Entries' : DISCREPANCY_LABELS[type]}
              </PillButton>
            )
          )}
        </div>

        <select
          aria-label="Filter by review status"
          value={reviewFilter}
          onChange={(e) => setReviewFilter(e.target.value as 'all' | ReviewStatus)}
          className="rounded-full border border-[#E2E0D8] bg-white px-3.5 py-1.5 text-xs font-medium text-[#1D1C1A] focus:border-[#2A2926] focus:outline-none"
        >
          <option value="all">All Review Statuses</option>
          <option value="needs_review">Needs Review</option>
          <option value="in_dispute">In Dispute</option>
          <option value="approved">Approved</option>
          <option value="resolved">Resolved</option>
        </select>
      </SurfaceCard>

      {/* Reconciliation Table */}
      <SurfaceCard className="overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Scale className="h-4 w-4" />}
              title={
                records.length === 0
                  ? 'No reconciliation records available'
                  : 'No records match current filter'
              }
              description={
                records.length === 0
                  ? 'Reconciliation items appear when bank feeds are compared with ledger entries.'
                  : 'Select another discrepancy type or review status.'
              }
              actionLabel={records.length > 0 ? 'Reset Filters' : undefined}
              onAction={
                records.length > 0
                  ? () => {
                      setTypeFilter('all');
                      setReviewFilter('all');
                    }
                  : undefined
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#E7E5DE] bg-[#F5F4F0] text-[11px] font-medium text-[#76736C]">
                  <th className="px-5 py-3">Ledger / Bank Date</th>
                  <th className="px-5 py-3">Entry Description</th>
                  <th className="px-5 py-3 text-right">Ledger</th>
                  <th className="px-5 py-3 text-right">Statement</th>
                  <th className="px-5 py-3 text-right">Variance</th>
                  <th className="px-5 py-3">Classification</th>
                  <th className="px-5 py-3">Review Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEAE4]">
                {filtered.map((rec) => {
                  const variance = computeDiscrepancyAmount(rec.ledgerAmount, rec.statementAmount);
                  const isEditing = editingNoteId === rec.id;

                  return (
                    <React.Fragment key={rec.id}>
                      <tr className="hover:bg-[#F5F4F0]/60">
                        <td className="whitespace-nowrap px-5 py-3.5 text-[#58554F] tabular-nums">
                          <div>{formatDate(rec.ledgerDate, settings.dateFormat)}</div>
                          <div className="text-[10px] text-[#9A968E]">
                            Stmt: {formatDate(rec.statementDate, settings.dateFormat)}
                          </div>
                        </td>
                        <td className="max-w-[260px] px-5 py-3.5">
                          <p className="truncate font-medium text-[#1D1C1A]">{rec.description}</p>
                          <p className="truncate text-[11px] text-[#76736C]">{rec.counterparty}</p>
                          {rec.resolutionNote && (
                            <p className="mt-1 text-[10px] text-[#6E5C38]">{rec.resolutionNote}</p>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-right font-medium text-[#1D1C1A] tabular-nums">
                          {formatCurrency(rec.ledgerAmount, settings.currency, {
                            showPositiveSign: true,
                          })}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-right font-medium text-[#58554F] tabular-nums">
                          {formatCurrency(rec.statementAmount, settings.currency, {
                            showPositiveSign: true,
                          })}
                        </td>
                        <td
                          className={`whitespace-nowrap px-5 py-3.5 text-right font-medium tabular-nums ${
                            isValidAmount(variance) && variance !== 0
                              ? 'text-[#994837]'
                              : 'text-[#58554F]'
                          }`}
                        >
                          {formatCurrency(variance, settings.currency, { showPositiveSign: true })}
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5">
                          <StatusBadge
                            label={DISCREPANCY_LABELS[rec.discrepancyType]}
                            tone={discrepancyTone(rec.discrepancyType)}
                          />
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5">
                          <StatusBadge
                            label={REVIEW_LABELS[rec.reviewStatus]}
                            tone={reviewTone(rec.reviewStatus)}
                          />
                        </td>
                        <td className="whitespace-nowrap px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            {rec.reviewStatus !== 'approved' && rec.reviewStatus !== 'resolved' ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setEditingNoteId(isEditing ? null : rec.id)}
                                  className="inline-flex items-center gap-1 rounded-full border border-[#D6E6DA] bg-[#EFF5F0] px-2.5 py-1 text-[10px] font-medium text-[#3F6649] hover:bg-[#E1EDE4]"
                                >
                                  <Check className="h-2.5 w-2.5" />
                                  Resolve
                                </button>
                                {rec.reviewStatus !== 'in_dispute' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onUpdateRecord(rec.id, { reviewStatus: 'in_dispute' })
                                    }
                                    className="inline-flex items-center gap-1 rounded-full border border-[#EED8D3] bg-[#F9F0EE] px-2.5 py-1 text-[10px] font-medium text-[#994837] hover:bg-[#F4E3DF]"
                                  >
                                    <ShieldAlert className="h-2.5 w-2.5" />
                                    Dispute
                                  </button>
                                )}
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateRecord(rec.id, { reviewStatus: 'needs_review' })
                                }
                                className="rounded-full border border-[#E2E0D8] bg-white px-2.5 py-1 text-[10px] font-medium text-[#58554F] hover:bg-[#EEEDE8]"
                              >
                                Reopen
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                      {isEditing && (
                        <tr className="bg-[#F5F4F0]">
                          <td colSpan={8} className="px-5 py-3">
                            <div className="flex flex-wrap items-center gap-2">
                              <input
                                type="text"
                                value={noteDrafts[rec.id] ?? rec.resolutionNote ?? ''}
                                onChange={(e) =>
                                  setNoteDrafts((prev) => ({ ...prev, [rec.id]: e.target.value }))
                                }
                                placeholder="Add audit resolution note (optional)..."
                                className="min-w-[240px] flex-1 rounded-xl border border-[#E2E0D8] bg-white px-3 py-1.5 text-xs text-[#1D1C1A] focus:border-[#2A2926] focus:outline-none"
                              />
                              <PillButton
                                variant="primary"
                                onClick={() => handleSaveResolution(rec)}
                              >
                                Confirm Resolution
                              </PillButton>
                              <PillButton onClick={() => setEditingNoteId(null)}>Cancel</PillButton>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}
