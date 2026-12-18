import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Info,
  Lightbulb,
  Sparkles,
} from 'lucide-react';
import type { ActionStatus, IllustrativeInsight, NavSectionId } from '../types/finops';
import { EmptyState, PillButton, StatusBadge, SurfaceCard } from '../components/ui/Primitives';

interface InsightsPageProps {
  insights: IllustrativeInsight[];
  onUpdateInsightStatus: (id: string, status: ActionStatus) => void;
  onInspectTransaction: (searchTerm: string, targetSection: NavSectionId) => void;
}

export function InsightsPage({
  insights,
  onUpdateInsightStatus,
  onInspectTransaction,
}: InsightsPageProps) {
  const [categoryFilter, setCategoryFilter] = useState<
    'all' | 'observation' | 'anomaly' | 'pattern' | 'action'
  >('all');

  const filtered = useMemo(() => {
    if (categoryFilter === 'all') return insights;
    return insights.filter((item) => item.category === categoryFilter);
  }, [insights, categoryFilter]);

  const severityBadge = (sev: IllustrativeInsight['severity']) => {
    if (sev === 'attention') return { label: 'Alert', tone: 'terracotta' as const };
    if (sev === 'opportunity') return { label: 'Suggested Action', tone: 'sage' as const };
    return { label: 'Observation', tone: 'champagne' as const };
  };

  const categoryIcon = (cat: IllustrativeInsight['category']) => {
    if (cat === 'anomaly') return <AlertTriangle className="h-4 w-4 text-[#994837]" />;
    if (cat === 'action') return <Lightbulb className="h-4 w-4 text-[#3F6649]" />;
    return <Sparkles className="h-4 w-4 text-[#6E5C38]" />;
  };

  return (
    <div className="space-y-5">
      {/* Explicit Illustrative Preview Banner */}
      <SurfaceCard className="border-[#E2D8C0] bg-gradient-to-r from-[#FAF9F6] to-[#F6F1E5] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#DFD2B5] bg-[#FAF9F6] text-[#6E5C38]">
              <Info className="h-4 w-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-medium text-[#1D1C1A]">
                  Illustrative Financial Intelligence Preview
                </h2>
                <StatusBadge label="Sample Static Insights" tone="champagne" />
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#58554F]">
                These observations, anomaly alerts, and suggested actions are illustrative frontend
                examples based on sample ledger patterns. No live AI model or external analysis
                backend is connected in this release.
              </p>
            </div>
          </div>
        </div>
      </SurfaceCard>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(
          [
            { id: 'all', label: 'All Insights' },
            { id: 'anomaly', label: 'Unusual Alerts' },
            { id: 'pattern', label: 'Spending Patterns' },
            { id: 'observation', label: 'Observations' },
            { id: 'action', label: 'Suggested Actions' },
          ] as const
        ).map((tab) => (
          <PillButton
            key={tab.id}
            variant={categoryFilter === tab.id ? 'primary' : 'secondary'}
            onClick={() => setCategoryFilter(tab.id)}
          >
            {tab.label}
          </PillButton>
        ))}
      </div>

      {/* Insights Grid */}
      {filtered.length === 0 ? (
        <SurfaceCard className="p-6">
          <EmptyState
            title="No insights in this category"
            description="Select another insight category to review illustrative observations."
            actionLabel="Show All Insights"
            onAction={() => setCategoryFilter('all')}
          />
        </SurfaceCard>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((item) => {
            const badge = severityBadge(item.severity);
            return (
              <SurfaceCard key={item.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#E7E5DE] bg-[#F5F4F0]">
                        {categoryIcon(item.category)}
                      </span>
                      <StatusBadge label={badge.label} tone={badge.tone} />
                    </div>
                    <StatusBadge
                      label={
                        item.status === 'applied'
                          ? 'Applied'
                          : item.status === 'dismissed'
                            ? 'Dismissed'
                            : 'Open'
                      }
                      tone={
                        item.status === 'applied'
                          ? 'sage'
                          : item.status === 'dismissed'
                            ? 'neutral'
                            : 'champagne'
                      }
                    />
                  </div>

                  <h3 className="mt-3.5 text-[15px] font-medium tracking-tight text-[#1D1C1A]">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#58554F]">{item.summary}</p>

                  {item.metricLabel && item.metricValue && (
                    <div className="mt-3.5 flex items-center justify-between rounded-xl border border-[#ECEAE4] bg-[#F5F4F0] px-3.5 py-2.5">
                      <span className="text-[11px] text-[#76736C]">{item.metricLabel}</span>
                      <span className="text-sm font-medium text-[#1D1C1A] tabular-nums">
                        {item.metricValue}
                      </span>
                    </div>
                  )}

                  <div className="mt-3.5 rounded-xl border border-dashed border-[#DFDDD5] bg-[#FAF9F6] px-3.5 py-2.5">
                    <p className="text-[10px] font-medium uppercase tracking-wider text-[#76736C]">
                      Suggested Action (Illustrative)
                    </p>
                    <p className="mt-0.5 text-xs text-[#2A2926]">{item.suggestedAction}</p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#ECEAE4] pt-3.5">
                  <div>
                    {item.relatedTransactionId && (
                      <button
                        type="button"
                        onClick={() =>
                          onInspectTransaction(
                            item.relatedTransactionId === 'tx-103'
                              ? 'AWS'
                              : 'Delaware',
                            'transactions'
                          )
                        }
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#2A2926] hover:underline"
                      >
                        Inspect Related Entry
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {item.status === 'pending' ? (
                      <>
                        <PillButton onClick={() => onUpdateInsightStatus(item.id, 'dismissed')}>
                          Dismiss
                        </PillButton>
                        <PillButton
                          variant="primary"
                          onClick={() => onUpdateInsightStatus(item.id, 'applied')}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Mark Actioned
                        </PillButton>
                      </>
                    ) : (
                      <PillButton onClick={() => onUpdateInsightStatus(item.id, 'pending')}>
                        Reopen
                      </PillButton>
                    )}
                  </div>
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
