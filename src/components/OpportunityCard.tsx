import { useState } from 'react';
import { CheckCircle2, ExternalLink, SkipForward, XCircle } from 'lucide-react';
import type { OpportunitySummary, RejectReason } from '../types';
import { REJECT_REASONS } from '../constants';
import { LowMatchWarning, ScoreBreakdown } from './GradeDisplay';
import MatchScoreRing from './ui/MatchScoreRing';

interface OpportunityCardProps {
  opportunity: OpportunitySummary;
  onApprove: (id: string) => Promise<void>;
  onSkip: (id: string) => Promise<void>;
  onReject: (id: string, reason: RejectReason) => Promise<void>;
  onViewDetails?: (id: string) => void;
  busy?: boolean;
  scoreWarningThreshold?: number;
}

export default function OpportunityCard({
  opportunity: opp,
  onApprove,
  onSkip,
  onReject,
  onViewDetails,
  busy,
  scoreWarningThreshold = 40,
}: OpportunityCardProps) {
  const [rejectReason, setRejectReason] = useState<RejectReason>('other');
  const [showReject, setShowReject] = useState(false);
  const hasFeedback = Boolean(opp.user_feedback);
  const score = opp.overall_score;
  const location = [opp.city, opp.country].filter(Boolean).join(', ') || '—';

  return (
    <article className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 min-w-0 space-y-2">
          <h3 className="text-[18px] font-semibold tracking-[-0.02em] text-ink leading-snug">
            {opp.title}
          </h3>
          <p className="text-[14px] text-ink font-medium truncate">{opp.company}</p>
          <p className="text-[13px] text-muted truncate">{location}</p>
          <LowMatchWarning score={score} threshold={scoreWarningThreshold} />
          <ScoreBreakdown dimensions={opp} />
        </div>
        <MatchScoreRing score={score} size="md" className="sm:w-[8.25rem] shrink-0" />
      </div>

      <div className="flex flex-wrap gap-2">
        {opp.visa_status && <Tag>Visa: {opp.visa_status}</Tag>}
        {opp.classification && <Tag>{opp.classification.replace(/_/g, ' ')}</Tag>}
        {opp.archetype && <Tag>{opp.archetype.replace(/_/g, ' ')}</Tag>}
        {opp.salary?.usd_min != null && opp.salary?.usd_max != null && (
          <Tag>
            ≈ ${Math.round(opp.salary.usd_min / 1000)}–{Math.round(opp.salary.usd_max / 1000)}k/yr
          </Tag>
        )}
        {!opp.salary?.usd_min && opp.salary_display && <Tag>{opp.salary_display}</Tag>}
        {opp.repost?.is_repost && (
          <Tag tone="info">
            Reposted{opp.repost.first_seen ? ` — first seen ${opp.repost.first_seen}` : ''}
          </Tag>
        )}
        {opp.legitimacy_flags && opp.legitimacy_flags.length > 0 && (
          <Tag tone="warn" title={opp.legitimacy_flags.map((f) => f.detail).join('; ')}>
            Suspicious listing
          </Tag>
        )}
        {opp.is_stale && <Tag tone="warn">Stale listing</Tag>}
        {hasFeedback && <Tag tone="ok">{opp.user_feedback}</Tag>}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap items-center gap-2 mr-auto">
          {onViewDetails && (
            <button type="button" onClick={() => onViewDetails(opp.id)} className="ui-btn-secondary">
              Details
            </button>
          )}
          {opp.url && (
            <a href={opp.url} target="_blank" rel="noopener noreferrer" className="ui-btn-ghost">
              <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} /> Posting
            </a>
          )}
        </div>

        {!hasFeedback && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button type="button" disabled={busy} onClick={() => onApprove(opp.id)} className="ui-btn-primary">
              <CheckCircle2 className="w-4 h-4" strokeWidth={1.75} /> Approve
            </button>
            <button type="button" disabled={busy} onClick={() => onSkip(opp.id)} className="ui-btn-secondary">
              <SkipForward className="w-4 h-4" strokeWidth={1.75} /> Skip
            </button>
            <button
              type="button"
              disabled={busy}
              aria-expanded={showReject}
              onClick={() => setShowReject((v) => !v)}
              className="ui-btn-danger"
            >
              <XCircle className="w-4 h-4" strokeWidth={1.75} /> Reject
            </button>
          </div>
        )}
      </div>

      {showReject && !hasFeedback && (
        <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-line">
          <select
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value as RejectReason)}
            className="bg-surface border border-line text-[14px] px-3 py-2 rounded-[12px] text-ink"
          >
            {REJECT_REASONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={busy}
            onClick={() => onReject(opp.id, rejectReason)}
            className="ui-btn-danger border border-danger/20 bg-danger-soft"
          >
            Confirm reject
          </button>
        </div>
      )}
    </article>
  );
}

function Tag({
  children,
  tone = 'neutral',
  title,
}: {
  children: React.ReactNode;
  tone?: 'neutral' | 'info' | 'warn' | 'ok';
  title?: string;
}) {
  const tones = {
    neutral: 'bg-soft border-line text-muted',
    info: 'bg-accent-soft border-accent/20 text-accent',
    warn: 'bg-warn-soft border-warn/20 text-warn',
    ok: 'bg-accent-soft border-accent/25 text-accent',
  };
  return (
    <span
      title={title}
      className={`px-2.5 py-1 text-[12px] font-medium border rounded-full capitalize ${tones[tone]}`}
    >
      {children}
    </span>
  );
}
