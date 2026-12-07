import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useAsync } from '../hooks/useAsync';
import { listApplications } from '../api/applications';
import {
  compareOffers,
  generateInterviewPack,
  getInterviewPack,
  getOfferTerms,
  saveOfferTerms,
  submitMockAnswer,
} from '../api/autopilot';
import { ApiError } from '../api/client';
import type { InterviewPackResponse, MockTurnResponse, OfferCompareResponse, OfferTerms } from '../types';
import CompanyResearchPanel from './CompanyResearchPanel';
import PageHeader from './ui/PageHeader';
import { EmptyState, ErrorState, LoadingState } from './ui/AsyncStates';

function asMoney(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const amount = Number(trimmed);
  return Number.isFinite(amount) ? amount : null;
}

function money(amount: number | null, currency: string | null) {
  if (amount == null) return '—';
  return `${currency || 'USD'} ${amount.toLocaleString()}`;
}

export default function Prep() {
  const { token } = useAuth();
  const [params, setParams] = useSearchParams();
  const selectedId = params.get('application');
  const apps = useAsync(
    async (signal) => {
      if (!token) return null;
      return listApplications(token, signal);
    },
    [token],
    Boolean(token),
  );

  const items = apps.data?.applications ?? [];
  const selected = items.find((item) => item.id === selectedId) ?? items[0] ?? null;

  useEffect(() => {
    if (!selected || selectedId === selected.id) return;
    setParams({ application: selected.id }, { replace: true });
  }, [selected, selectedId, setParams]);

  return (
    <div>
      <PageHeader
        title="Prep."
        subtitle="Company brief, a text mock, and a side-by-side of the roles you are tracking. You still attend the interview."
      />
      {apps.loading ? (
        <LoadingState />
      ) : apps.error ? (
        <ErrorState message={apps.error} onRetry={apps.refetch} />
      ) : items.length === 0 ? (
        <EmptyState message="Track an application first. Prep is built from jobs already in your tracker." />
      ) : (
        <div className="grid lg:grid-cols-[240px_minmax(0,1fr)] gap-4">
          <aside className="space-y-1" aria-label="Tracked applications">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={selected?.id === item.id}
                onClick={() => setParams({ application: item.id })}
                className={`w-full text-left px-3 py-2 rounded-[12px] border ${
                  selected?.id === item.id
                    ? 'border-accent bg-accent-soft'
                    : 'border-line bg-surface'
                }`}
              >
                <p className="text-[14px] font-medium text-ink line-clamp-2">{item.title}</p>
                <p className="text-[12px] text-muted truncate">
                  {item.company} · {item.status}
                </p>
              </button>
            ))}
          </aside>
          {selected && (
            <div className="space-y-4 min-w-0">
              <CompanyResearchPanel
                company={selected.company}
                jobTitle={selected.title}
                applicationId={selected.id}
              />
              <TextMock applicationId={selected.id} />
              <OfferBoard applications={items} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TextMock({ applicationId }: { applicationId: string }) {
  const { token } = useAuth();
  const [pack, setPack] = useState<InterviewPackResponse | null>(null);
  const [index, setIndex] = useState(0);
  const [answer, setAnswer] = useState('');
  const [turn, setTurn] = useState<MockTurnResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPack(null);
    setIndex(0);
    setAnswer('');
    setTurn(null);
    setError(null);
    if (!token) return;
    let cancelled = false;
    getInterviewPack(token, applicationId)
      .then((result) => {
        if (!cancelled) setPack(result);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err instanceof ApiError && err.statusCode === 404) return;
        setError(err instanceof ApiError ? err.message : 'Could not load the mock');
      });
    return () => {
      cancelled = true;
    };
  }, [token, applicationId]);

  const question = pack?.mock_questions[index]?.question ?? turn?.next_question ?? null;

  const start = async () => {
    if (!token) return;
    setBusy(true);
    setError(null);
    try {
      const result = await generateInterviewPack(token, applicationId);
      setPack(result);
      setIndex(0);
      setAnswer('');
      setTurn(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not start the mock');
    } finally {
      setBusy(false);
    }
  };

  const submit = async () => {
    if (!token || !answer.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const result = await submitMockAnswer(token, applicationId, {
        question_index: index,
        answer: answer.trim(),
      });
      setTurn(result);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not score that answer');
    } finally {
      setBusy(false);
    }
  };

  const next = () => {
    if (turn?.next_index == null) return;
    setIndex(turn.next_index);
    setAnswer('');
    setTurn(null);
  };

  return (
    <section className="sophisticated-card p-6 space-y-4">
      <h3 className="text-[17px] font-semibold tracking-[-0.02em]">Text mock</h3>
      <p className="text-[14px] text-muted">
        Answer in writing. Feedback uses only what you typed. Voice practice is not part of this step.
      </p>
      {error && <p className="text-[14px] text-[#b00020]">{error}</p>}
      {!pack && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void start()}
          className="ui-btn-primary disabled:opacity-50"
        >
          {busy ? 'Preparing…' : 'Start text mock'}
        </button>
      )}
      {pack && question && !turn && (
        <div className="space-y-3">
          <p className="text-[12px] text-muted">
            Question {index + 1} of {pack.mock_questions.length}
          </p>
          <p className="text-[15px] text-ink">{question}</p>
          {pack.mock_questions[index]?.tip && (
            <p className="text-[13px] text-muted">{pack.mock_questions[index].tip}</p>
          )}
          <label className="block text-[13px] text-muted" htmlFor="mock-answer">
            Your answer
            <textarea
              id="mock-answer"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              rows={6}
              className="mt-1 w-full text-[14px] px-3 py-2.5 rounded-[12px] border border-line bg-surface text-ink"
            />
          </label>
          <button
            type="button"
            disabled={busy || answer.trim().length === 0}
            onClick={() => void submit()}
            className="ui-btn-primary disabled:opacity-50"
          >
            {busy ? 'Reading…' : 'Score this answer'}
          </button>
        </div>
      )}
      {turn && (
        <div className="space-y-3 text-[14px]">
          <p className="text-ink">{turn.question}</p>
          <p className="font-medium text-ink">Score {turn.score} / 5</p>
          <p className="text-ink leading-relaxed">{turn.feedback}</p>
          <div>
            <p className="text-[12px] text-muted mb-1">Tighter version from your facts</p>
            <p className="text-ink leading-relaxed">{turn.stronger_version}</p>
          </div>
          {turn.done ? (
            <p className="text-muted">That was the last question in this pack.</p>
          ) : (
            <button
              type="button"
              onClick={next}
              className="px-4 py-2 text-[14px] font-medium rounded-full border border-line"
            >
              Next question
            </button>
          )}
        </div>
      )}
    </section>
  );
}

function OfferBoard({
  applications,
}: {
  applications: { id: string; company: string; title: string; status: string }[];
}) {
  const { token } = useAuth();
  const [selected, setSelected] = useState<string[]>([]);
  const [terms, setTerms] = useState<Record<string, OfferTerms>>({});
  const [result, setResult] = useState<OfferCompareResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token || selected.length === 0) return;
    let cancelled = false;
    Promise.all(
      selected.map(async (id) => {
        const saved = await getOfferTerms(token, id);
        return [id, saved] as const;
      }),
    )
      .then((rows) => {
        if (cancelled) return;
        setTerms((current) => {
          const next = { ...current };
          for (const [id, saved] of rows) {
            next[id] = {
              base_annual: saved.base_annual,
              bonus_annual: saved.bonus_annual,
              equity_notes: saved.equity_notes,
              currency: saved.currency || 'USD',
            };
          }
          return next;
        });
      })
      .catch(() => {
        if (!cancelled) setError('Could not load the pay bands you entered.');
      });
    return () => {
      cancelled = true;
    };
  }, [token, selected]);

  const toggle = (id: string) => {
    setResult(null);
    setSelected((current) => {
      if (current.includes(id)) return current.filter((item) => item !== id);
      if (current.length >= 3) return current;
      return [...current, id];
    });
  };

  const updateTerm = (id: string, patch: Partial<OfferTerms>) => {
    setTerms((current) => ({
      ...current,
      [id]: {
        base_annual: current[id]?.base_annual ?? null,
        bonus_annual: current[id]?.bonus_annual ?? null,
        equity_notes: current[id]?.equity_notes ?? null,
        currency: current[id]?.currency ?? 'USD',
        ...patch,
      },
    }));
  };

  const persist = async (id: string) => {
    if (!token || !terms[id]) return;
    try {
      await saveOfferTerms(token, id, terms[id]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save that pay band');
    }
  };

  const compare = async () => {
    if (!token || selected.length < 2) return;
    setBusy(true);
    setError(null);
    try {
      await Promise.all(selected.map((id) => (terms[id] ? saveOfferTerms(token, id, terms[id]) : null)));
      setResult(await compareOffers(token, { application_ids: selected }));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Compare failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="sophisticated-card p-6 space-y-4">
      <h3 className="text-[17px] font-semibold tracking-[-0.02em]">Offer comparison</h3>
      <p className="text-[14px] text-muted">
        Pick two or three tracked roles. Posted ranges come from the job. Base, bonus, and equity are numbers you enter.
      </p>
      <div className="flex flex-wrap gap-2">
        {applications.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={selected.includes(item.id)}
            onClick={() => toggle(item.id)}
            className={`text-[13px] px-3 py-1.5 rounded-full border ${
              selected.includes(item.id) ? 'border-accent bg-accent text-white' : 'border-line bg-soft text-ink'
            }`}
          >
            {item.company}
          </button>
        ))}
      </div>
      {selected.map((id) => {
        const item = applications.find((row) => row.id === id);
        const band = terms[id];
        return (
          <div key={id} className="grid sm:grid-cols-4 gap-2 items-end">
            <p className="text-[13px] font-medium text-ink sm:col-span-4">{item?.company}</p>
            <label className="text-[12px] text-muted">
              Currency
              <input
                value={band?.currency ?? 'USD'}
                onChange={(e) => updateTerm(id, { currency: e.target.value.toUpperCase() })}
                onBlur={() => void persist(id)}
                className="mt-1 w-full text-[14px] px-3 py-2 rounded-[12px] border border-line bg-surface"
              />
            </label>
            <label className="text-[12px] text-muted">
              Base / year
              <input
                inputMode="numeric"
                value={band?.base_annual ?? ''}
                onChange={(e) => updateTerm(id, { base_annual: asMoney(e.target.value) })}
                onBlur={() => void persist(id)}
                className="mt-1 w-full text-[14px] px-3 py-2 rounded-[12px] border border-line bg-surface"
              />
            </label>
            <label className="text-[12px] text-muted">
              Bonus / year
              <input
                inputMode="numeric"
                value={band?.bonus_annual ?? ''}
                onChange={(e) => updateTerm(id, { bonus_annual: asMoney(e.target.value) })}
                onBlur={() => void persist(id)}
                className="mt-1 w-full text-[14px] px-3 py-2 rounded-[12px] border border-line bg-surface"
              />
            </label>
            <label className="text-[12px] text-muted">
              Equity
              <input
                value={band?.equity_notes ?? ''}
                onChange={(e) => updateTerm(id, { equity_notes: e.target.value })}
                onBlur={() => void persist(id)}
                className="mt-1 w-full text-[14px] px-3 py-2 rounded-[12px] border border-line bg-surface"
              />
            </label>
          </div>
        );
      })}
      {error && <p className="text-[14px] text-[#b00020]">{error}</p>}
      <button
        type="button"
        disabled={busy || selected.length < 2}
        onClick={() => void compare()}
        className="ui-btn-primary disabled:opacity-50"
      >
        {busy ? 'Comparing…' : 'Compare selected'}
      </button>
      {result && (
        <div className="space-y-3">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="text-muted">
                  <th className="py-2 pr-3 font-medium">Role</th>
                  <th className="py-2 pr-3 font-medium">Posted</th>
                  <th className="py-2 pr-3 font-medium">Your base</th>
                  <th className="py-2 pr-3 font-medium">Your bonus</th>
                  <th className="py-2 font-medium">Remote</th>
                </tr>
              </thead>
              <tbody>
                {result.rows.map((row) => (
                  <tr key={row.application_id} className="border-t border-line">
                    <td className="py-2 pr-3 text-ink">
                      {row.company}
                      <span className="block text-muted">{row.title}</span>
                    </td>
                    <td className="py-2 pr-3 text-ink">
                      {row.salary_display || money(row.salary_min, row.salary_currency)}
                    </td>
                    <td className="py-2 pr-3 text-ink">{money(row.entered_base, row.entered_currency)}</td>
                    <td className="py-2 pr-3 text-ink">{money(row.entered_bonus, row.entered_currency)}</td>
                    <td className="py-2 text-ink">{row.remote_type || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[14px] text-ink leading-relaxed">{result.summary}</p>
          <ul className="list-disc list-inside text-[14px] text-muted">
            {result.negotiation_bullets.map((bullet) => (
              <li key={bullet}>{bullet}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
