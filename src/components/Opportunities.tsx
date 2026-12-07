import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  MapPin,
  Banknote,
  Monitor,
  Search,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useProfile } from '../context/ProfileContext';
import { useAsync } from '../hooks/useAsync';
import { useOpportunityActions } from '../hooks/useOpportunityActions';
import { useOpportunityDetail } from '../hooks/useOpportunityDetail';
import {
  approveOpportunity,
  listOpportunities,
  rejectOpportunity,
  semanticSearchJobs,
  skipOpportunity,
  type OpportunityListParams,
  type SemanticJobMatch,
} from '../api/opportunities';
import { ApiError } from '../api/client';
import OpportunityDetailPanel from '../components/OpportunityDetailPanel';
import { CLASSIFICATION_OPTIONS, COUNTRY_OPTIONS, ARCHETYPE_OPTIONS, VISA_STATUS_OPTIONS } from '../constants';
import FilterChipGroup from '../components/ui/FilterChipGroup';
import MatchScoreRing from '../components/ui/MatchScoreRing';
import { EmptyState, ErrorState, InlineAlert, LoadingState } from '../components/ui/AsyncStates';
import PageHeader from '../components/ui/PageHeader';
import type { OpportunitySummary } from '../types';

interface MultiFilters {
  countries: string[];
  visa_statuses: string[];
  archetypes: string[];
  classifications: string[];
}

const EMPTY_MULTI: MultiFilters = {
  countries: [],
  visa_statuses: [],
  archetypes: [],
  classifications: [],
};

function freshnessBits(opp: OpportunitySummary): string[] {
  const bits: string[] = [];
  if (opp.posted_at) {
    const posted = new Date(opp.posted_at);
    const days = Math.floor((Date.now() - posted.getTime()) / 86_400_000);
    if (Number.isFinite(days) && days >= 0) {
      bits.push(days === 0 ? 'Posted today' : `${days}d ago`);
    }
  }
  if (opp.repost?.is_repost) bits.push('Repost');
  if (opp.is_stale) bits.push('Stale');
  if (opp.legitimacy_flags?.length) bits.push('Check listing');
  return bits;
}

function salaryLabel(opp: OpportunitySummary): string {
  if (opp.salary?.usd_min != null && opp.salary?.usd_max != null) {
    return `$${Math.round(opp.salary.usd_min / 1000)}–${Math.round(opp.salary.usd_max / 1000)}k`;
  }
  return opp.salary_display || 'Pay not listed';
}

function JobFeedCard({
  opp,
  selected,
  lowMatch,
  onSelect,
}: {
  opp: OpportunitySummary;
  selected: boolean;
  lowMatch: boolean;
  onSelect: () => void;
}) {
  const location = [opp.city, opp.country].filter(Boolean).join(', ') || 'Location open';
  const tags = freshnessBits(opp);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={`job-feed-card w-full text-left p-4 sm:p-5 cursor-pointer ${selected ? 'is-selected' : ''}`}
    >
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="min-w-0 flex-1 space-y-3">
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tags.map((tag) => (
                <span
                  key={tag}
                  className="px-2 py-0.5 text-[11px] font-medium rounded-full bg-soft border border-line text-muted"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
          <div>
            <p className="text-[17px] font-semibold tracking-[-0.02em] text-ink leading-snug line-clamp-2">
              {opp.title}
            </p>
            <p className="text-[14px] text-muted mt-1 truncate">{opp.company}</p>
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-[13px] text-muted">
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <MapPin className="w-3.5 h-3.5 shrink-0 text-accent" strokeWidth={1.75} />
              <span className="truncate">{location}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <Monitor className="w-3.5 h-3.5 shrink-0 text-accent" strokeWidth={1.75} />
              <span className="truncate capitalize">{opp.remote_type?.replace(/_/g, ' ') || 'Flexible'}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 min-w-0">
              <Banknote className="w-3.5 h-3.5 shrink-0 text-accent" strokeWidth={1.75} />
              <span className="truncate">{salaryLabel(opp)}</span>
            </span>
            {opp.visa_status && (
              <span className="truncate capitalize">Visa · {opp.visa_status}</span>
            )}
          </div>
          {opp.fit_reasoning ? (
            <p className="text-[13px] text-muted line-clamp-2 leading-relaxed">{opp.fit_reasoning}</p>
          ) : null}
          {lowMatch && <p className="text-[12px] font-medium text-warn">Below your score bar</p>}
        </div>
        <div className="sm:shrink-0 sm:self-stretch flex sm:items-stretch">
          <MatchScoreRing score={opp.overall_score} className="w-full sm:w-[8.25rem]" />
        </div>
      </div>
    </button>
  );
}

export default function Opportunities() {
  const { token } = useAuth();
  const { profile } = useProfile();
  const scoreThreshold = profile?.score_warning_threshold ?? 40;
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<Omit<OpportunityListParams, 'page'>>({
    page_size: 25,
    min_score: 50,
  });
  const [multiFilters, setMultiFilters] = useState<MultiFilters>(EMPTY_MULTI);
  const { selectedId, setSelectedId, detail } = useOpportunityDetail(token);
  const [semantic, setSemantic] = useState<SemanticJobMatch[] | null>(null);
  const [semanticMessage, setSemanticMessage] = useState<string | null>(null);
  const [semanticBusy, setSemanticBusy] = useState(false);
  const [semanticError, setSemanticError] = useState<string | null>(null);

  const runSemanticSearch = async () => {
    if (!token) return;
    setSemanticBusy(true);
    setSemanticError(null);
    try {
      const result = await semanticSearchJobs(token);
      setSemantic(result.matches);
      setSemanticMessage(result.message);
    } catch (err) {
      setSemanticError(err instanceof ApiError ? err.message : 'Could not run wording search');
    } finally {
      setSemanticBusy(false);
    }
  };

  const queryParams = useMemo(
    (): OpportunityListParams => ({
      ...filters,
      page,
      countries: multiFilters.countries.length ? multiFilters.countries.join(',') : undefined,
      visa_statuses: multiFilters.visa_statuses.length ? multiFilters.visa_statuses.join(',') : undefined,
      archetypes: multiFilters.archetypes.length ? multiFilters.archetypes.join(',') : undefined,
      classifications: multiFilters.classifications.length
        ? multiFilters.classifications.join(',')
        : undefined,
    }),
    [filters, page, multiFilters],
  );

  const list = useAsync(
    (signal) => {
      if (!token) return Promise.reject(new Error('Not authenticated'));
      return listOpportunities(token, queryParams, signal);
    },
    [token, JSON.stringify(queryParams)],
    Boolean(token),
  );

  const onActionSuccess = () => {
    list.refetch();
    if (selectedId) detail.refetch();
  };

  const { busyId, actionError, runAction } = useOpportunityActions(onActionSuccess);

  const applyFilters = () => {
    setPage(1);
    list.refetch();
  };

  const totalPages = list.data ? Math.max(1, Math.ceil(list.data.total / list.data.page_size)) : 1;

  const countryOptions = Object.entries(COUNTRY_OPTIONS).map(([value, label]) => ({ value, label }));
  const visaOptions = VISA_STATUS_OPTIONS.map((value) => ({ value, label: value }));
  const archetypeOptions = ARCHETYPE_OPTIONS.map((o) => ({ value: o.value, label: o.label }));
  const classificationOptions = CLASSIFICATION_OPTIONS.map((value) => ({
    value,
    label: value.replace(/_/g, ' '),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Jobs."
        subtitle="Recommended from your resume skills and past titles. You still apply yourself."
      />

      {actionError && <InlineAlert message={actionError} />}

      <aside data-coach-id="jobs-filters" className="sophisticated-card p-5 md:p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Search className="w-4 h-4 text-accent" strokeWidth={1.75} />
          <h2 className="text-[15px] font-semibold tracking-[-0.02em] text-ink">Filter jobs</h2>
        </div>
        <div className="space-y-4">
          <FilterChipGroup
            label="Countries"
            options={countryOptions}
            selected={multiFilters.countries}
            onChange={(countries) => setMultiFilters((f) => ({ ...f, countries }))}
          />
          <FilterChipGroup
            label="Archetype"
            options={archetypeOptions}
            selected={multiFilters.archetypes}
            onChange={(archetypes) => setMultiFilters((f) => ({ ...f, archetypes }))}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <FilterChipGroup
              label="Visa status"
              options={visaOptions}
              selected={multiFilters.visa_statuses}
              onChange={(visa_statuses) => setMultiFilters((f) => ({ ...f, visa_statuses }))}
            />
            <FilterChipGroup
              label="Classification"
              options={classificationOptions}
              selected={multiFilters.classifications}
              onChange={(classifications) => setMultiFilters((f) => ({ ...f, classifications }))}
            />
          </div>
        </div>

        <div className="border-t border-line pt-5 grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)_minmax(0,1.35fr)] lg:items-end">
          <div>
            <div className="flex items-baseline gap-2 mb-2">
              <label htmlFor="min-score" className="text-[13px] font-medium text-muted">
                Min score
              </label>
              <span className="text-[13px] font-medium tabular-nums text-ink">
                {filters.min_score ?? 0}
              </span>
            </div>
            <div className="h-11 flex items-center px-0.5">
              <input
                id="min-score"
                type="range"
                min={0}
                max={100}
                value={Number(filters.min_score ?? 0)}
                onChange={(e) => setFilters((f) => ({ ...f, min_score: Number(e.target.value) }))}
                className="w-full accent-accent"
              />
            </div>
          </div>
          <div>
            <label htmlFor="min-salary" className="text-[13px] font-medium text-muted block mb-2">
              Min USD salary (k)
            </label>
            <input
              id="min-salary"
              type="number"
              min={0}
              placeholder="e.g. 80"
              value={filters.min_salary_usd ? String(Math.round(Number(filters.min_salary_usd) / 1000)) : ''}
              onChange={(e) =>
                setFilters((f) => ({
                  ...f,
                  min_salary_usd: e.target.value ? Number(e.target.value) * 1000 : undefined,
                }))
              }
              className="w-full px-3 py-2.5 text-[14px]"
            />
          </div>
          <div>
            <p className="text-[13px] font-medium text-muted mb-2">Posted</p>
            <div className="flex items-center gap-2">
              <input
                type="date"
                aria-label="Posted from"
                value={String(filters.date_from ?? '')}
                onChange={(e) => setFilters((f) => ({ ...f, date_from: e.target.value || undefined }))}
                className="min-w-0 flex-1 px-3 py-2.5 text-[14px]"
              />
              <span className="text-muted text-[13px] shrink-0" aria-hidden>
                –
              </span>
              <input
                type="date"
                aria-label="Posted to"
                value={String(filters.date_to ?? '')}
                onChange={(e) => setFilters((f) => ({ ...f, date_to: e.target.value || undefined }))}
                className="min-w-0 flex-1 px-3 py-2.5 text-[14px]"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <label className="flex items-center gap-2.5 text-[14px] text-ink cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(filters.exclude_suspicious)}
              onChange={(e) =>
                setFilters((f) => ({ ...f, exclude_suspicious: e.target.checked || undefined }))
              }
              className="h-4 w-4 accent-accent"
            />
            Hide suspicious listings
          </label>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={semanticBusy}
              onClick={() => void runSemanticSearch()}
              className="ui-btn-secondary cursor-pointer disabled:opacity-50"
            >
              {semanticBusy ? 'Searching…' : 'Wording match'}
            </button>
            <button type="button" onClick={applyFilters} className="ui-btn-primary cursor-pointer">
              Apply filters
            </button>
          </div>
        </div>
        {(semantic || semanticMessage || semanticError) && (
          <div className="space-y-2 border-t border-line pt-4">
            <p className="text-[13px] text-muted">
              {semanticError || semanticMessage || 'Closest wording to your resume'}
            </p>
            {semantic && semantic.length > 0 && (
              <ul className="space-y-2">
                {semantic.map((row) => (
                  <li key={row.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(row.id)}
                      className="w-full text-left text-[14px] px-3 py-2 rounded-[12px] border border-line bg-surface hover:border-accent"
                    >
                      <span className="font-medium text-ink">{row.title}</span>
                      <span className="text-muted"> · {row.company}</span>
                      <span className="text-muted"> · wording {row.semantic_score.toFixed(0)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </aside>

      <div data-coach-id="jobs-list" className="grid xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] gap-5 lg:gap-6">
        <div className={selectedId ? 'order-2 xl:order-1' : undefined}>
          {list.loading ? (
            <LoadingState />
          ) : list.error ? (
            <ErrorState message={list.error} onRetry={list.refetch} />
          ) : !list.data?.items.length ? (
            <EmptyState message="No jobs clear this bar. Lower the minimum score to see weaker matches." />
          ) : (
            <>
              <div className="space-y-3 mb-4">
                {list.data.items.map((opp) => (
                  <JobFeedCard
                    key={opp.id}
                    opp={opp}
                    selected={selectedId === opp.id}
                    lowMatch={opp.overall_score != null && opp.overall_score < scoreThreshold}
                    onSelect={() => setSelectedId(opp.id)}
                  />
                ))}
              </div>
              <nav aria-label="Opportunity pages" className="flex items-center justify-between gap-2 text-[13px] text-muted">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="ui-btn-secondary"
                >
                  <ChevronLeft className="w-4 h-4" /> Prev
                </button>
                <span>
                  Page {page} of {totalPages}
                  <span className="text-muted"> · {list.data.total}</span>
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="ui-btn-secondary"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </nav>
            </>
          )}
        </div>

        <div className={selectedId ? 'order-1 xl:order-2' : 'hidden xl:block'}>
          {!selectedId ? (
            <EmptyState title="No job selected" message="Choose a role on the left to review the match and decide." />
          ) : detail.loading ? (
            <LoadingState message="Loading details…" />
          ) : detail.error ? (
            <ErrorState message={detail.error} onRetry={detail.refetch} />
          ) : detail.data ? (
            <OpportunityDetailPanel
              detail={detail.data}
              busy={busyId === detail.data.id}
              scoreWarningThreshold={scoreThreshold}
              onApprove={(id) => runAction(id, () => approveOpportunity(token!, id))}
              onSkip={(id) => runAction(id, () => skipOpportunity(token!, id))}
              onReject={(id, reason) =>
                runAction(id, () => rejectOpportunity(token!, id, { reason }))
              }
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
