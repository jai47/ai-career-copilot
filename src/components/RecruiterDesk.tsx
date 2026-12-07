import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  addPoolResume,
  createOrg,
  createRole,
  getFeatureFlags,
  getShortlist,
  listOrgs,
  listRoles,
  requestIntro,
  updateDiscoverable,
  getDiscoverable,
} from '../api/recruiter';
import { ApiError } from '../api/client';
import type { OrgSummary, RecruiterRole, Shortlist } from '../types';
import PageHeader from './ui/PageHeader';
import { LoadingState } from './ui/AsyncStates';

function splitSkills(value: string) {
  return value
    .split(',')
    .map((skill) => skill.trim())
    .filter(Boolean);
}

export default function RecruiterDesk() {
  const { token } = useAuth();
  const [enabled, setEnabled] = useState<boolean | null>(null);
  const [orgs, setOrgs] = useState<OrgSummary[]>([]);
  const [orgId, setOrgId] = useState<string | null>(null);
  const [roles, setRoles] = useState<RecruiterRole[]>([]);
  const [roleId, setRoleId] = useState<string | null>(null);
  const [orgName, setOrgName] = useState('');
  const [title, setTitle] = useState('');
  const [must, setMust] = useState('');
  const [location, setLocation] = useState('');
  const [resumeLabel, setResumeLabel] = useState('');
  const [resumeText, setResumeText] = useState('');
  const [shortlist, setShortlist] = useState<Shortlist | null>(null);
  const [discoverable, setDiscoverable] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getFeatureFlags()
      .then((flags) => {
        if (!cancelled) setEnabled(flags.recruiter_mode);
      })
      .catch(() => {
        if (!cancelled) setEnabled(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!token || !enabled) return;
    let cancelled = false;
    listOrgs(token)
      .then((rows) => {
        if (cancelled) return;
        setOrgs(rows);
        setOrgId((current) => current ?? rows[0]?.id ?? null);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Could not load organisations'));
    getDiscoverable(token)
      .then((settings) => {
        if (!cancelled) setDiscoverable(settings.discoverable);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [token, enabled]);

  useEffect(() => {
    if (!token || !orgId) return;
    let cancelled = false;
    listRoles(token, orgId)
      .then((rows) => {
        if (cancelled) return;
        setRoles(rows);
        setRoleId((current) => current ?? rows[0]?.id ?? null);
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Could not load roles'));
    return () => {
      cancelled = true;
    };
  }, [token, orgId]);

  if (enabled === null) return <LoadingState />;
  if (!enabled) {
    return (
      <div>
        <PageHeader
          title="Recruiter."
          subtitle="Organisations, shortlists, and introductions stay off until RECRUITER_MODE_ENABLED is true."
        />
      </div>
    );
  }

  const makeOrg = async (event: FormEvent) => {
    event.preventDefault();
    if (!token || orgName.trim().length < 2) return;
    setBusy(true);
    setError(null);
    try {
      const org = await createOrg(token, orgName.trim());
      setOrgs((current) => [org, ...current]);
      setOrgId(org.id);
      setOrgName('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create the organisation');
    } finally {
      setBusy(false);
    }
  };

  const makeRole = async (event: FormEvent) => {
    event.preventDefault();
    if (!token || !orgId || title.trim().length < 2) return;
    setBusy(true);
    setError(null);
    try {
      const role = await createRole(token, orgId, {
        title: title.trim(),
        must_have_skills: splitSkills(must),
        nice_to_have_skills: [],
        location: location.trim() || null,
      });
      setRoles((current) => [role, ...current]);
      setRoleId(role.id);
      setTitle('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create the role');
    } finally {
      setBusy(false);
    }
  };

  const upload = async (event: FormEvent) => {
    event.preventDefault();
    if (!token || !orgId || resumeText.trim().length < 20) return;
    setBusy(true);
    setError(null);
    try {
      await addPoolResume(token, orgId, {
        label: resumeLabel.trim() || 'Resume',
        resume_text: resumeText.trim(),
      });
      setResumeText('');
      setResumeLabel('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add that resume');
    } finally {
      setBusy(false);
    }
  };

  const loadShortlist = async () => {
    if (!token || !roleId) return;
    setBusy(true);
    setError(null);
    try {
      setShortlist(await getShortlist(token, roleId));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not score the shortlist');
    } finally {
      setBusy(false);
    }
  };

  const askIntro = async (candidateId: string) => {
    if (!token || !roleId) return;
    setBusy(true);
    setError(null);
    try {
      await requestIntro(token, roleId, candidateId);
      await loadShortlist();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not request an intro');
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Recruiter."
        subtitle="Shared organisation, an explainable shortlist, and introductions the candidate must accept before their email is shown."
      />
      {error && <p className="text-[14px] text-[#b00020]">{error}</p>}
      <label className="flex items-center gap-2 text-[14px]">
        <input
          type="checkbox"
          checked={discoverable}
          onChange={(event) => {
            const next = event.target.checked;
            setDiscoverable(next);
            if (token) void updateDiscoverable(token, { discoverable: next, hidden_from: [] });
          }}
        />
        Let recruiters score my skills. My name and email stay hidden until I accept an intro.
      </label>
      <form onSubmit={(event) => void makeOrg(event)} className="sophisticated-card p-6 space-y-3">
        <h3 className="text-[17px] font-semibold">Organisation</h3>
        <div className="flex flex-wrap gap-2">
          {orgs.map((org) => (
            <button
              key={org.id}
              type="button"
              aria-pressed={orgId === org.id}
              onClick={() => {
                setOrgId(org.id);
                setRoleId(null);
                setShortlist(null);
              }}
              className={`text-[13px] px-3 py-1.5 rounded-full border ${
                orgId === org.id ? 'bg-accent text-white border-accent' : 'border-line'
              }`}
            >
              {org.name}
            </button>
          ))}
        </div>
        <label className="block text-[13px] text-muted" htmlFor="org-name">
          New organisation
          <input
            id="org-name"
            value={orgName}
            onChange={(event) => setOrgName(event.target.value)}
            className="mt-1 w-full max-w-md text-[14px] px-3 py-2 rounded-[12px] border border-line bg-surface"
          />
        </label>
        <button type="submit" disabled={busy} className="ui-btn-primary disabled:opacity-50">
          Create organisation
        </button>
      </form>
      {orgId && (
        <>
          <form onSubmit={(event) => void makeRole(event)} className="sophisticated-card p-6 space-y-3">
            <h3 className="text-[17px] font-semibold">Role</h3>
            <div className="flex flex-wrap gap-2">
              {roles.map((role) => (
                <button
                  key={role.id}
                  type="button"
                  aria-pressed={roleId === role.id}
                  onClick={() => {
                    setRoleId(role.id);
                    setShortlist(null);
                  }}
                  className={`text-[13px] px-3 py-1.5 rounded-full border ${
                    roleId === role.id ? 'bg-accent text-white border-accent' : 'border-line'
                  }`}
                >
                  {role.title}
                </button>
              ))}
            </div>
            <label className="block text-[13px] text-muted" htmlFor="role-title">
              Title
              <input
                id="role-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="mt-1 w-full max-w-md text-[14px] px-3 py-2 rounded-[12px] border border-line bg-surface"
              />
            </label>
            <label className="block text-[13px] text-muted" htmlFor="role-skills">
              Must-have skills
              <input
                id="role-skills"
                value={must}
                onChange={(event) => setMust(event.target.value)}
                placeholder="python, sql"
                className="mt-1 w-full max-w-md text-[14px] px-3 py-2 rounded-[12px] border border-line bg-surface"
              />
            </label>
            <label className="block text-[13px] text-muted" htmlFor="role-location">
              Location
              <input
                id="role-location"
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                className="mt-1 w-full max-w-md text-[14px] px-3 py-2 rounded-[12px] border border-line bg-surface"
              />
            </label>
            <button type="submit" disabled={busy} className="ui-btn-primary disabled:opacity-50">
              Add role
            </button>
          </form>
          <form onSubmit={(event) => void upload(event)} className="sophisticated-card p-6 space-y-3">
            <h3 className="text-[17px] font-semibold">Private resume</h3>
            <p className="text-[14px] text-muted">
              Paste a resume this organisation already has. The score uses skills, years, and location from the text.
            </p>
            <label className="block text-[13px] text-muted" htmlFor="resume-label">
              Label
              <input
                id="resume-label"
                value={resumeLabel}
                onChange={(event) => setResumeLabel(event.target.value)}
                className="mt-1 w-full max-w-md text-[14px] px-3 py-2 rounded-[12px] border border-line bg-surface"
              />
            </label>
            <label className="block text-[13px] text-muted" htmlFor="resume-text">
              Resume text
              <textarea
                id="resume-text"
                value={resumeText}
                onChange={(event) => setResumeText(event.target.value)}
                rows={5}
                className="mt-1 w-full text-[14px] px-3 py-2 rounded-[12px] border border-line bg-surface"
              />
            </label>
            <button type="submit" disabled={busy} className="ui-btn-primary disabled:opacity-50">
              Add to pool
            </button>
          </form>
          <section className="sophisticated-card p-6 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-[17px] font-semibold">Shortlist</h3>
              <button
                type="button"
                disabled={busy || !roleId}
                onClick={() => void loadShortlist()}
                className="ui-btn-primary disabled:opacity-50"
              >
                Score
              </button>
            </div>
            {shortlist && (
              <ul className="space-y-3">
                {shortlist.candidates.map((candidate) => (
                  <li key={`${candidate.source}-${candidate.id}`} className="border border-line rounded-[12px] p-3 text-[14px]">
                    <p className="font-medium text-ink">
                      {candidate.label} · {candidate.overall.toFixed(0)}
                    </p>
                    <p className="text-muted">
                      Skills {candidate.skill_score.toFixed(0)} · Experience {candidate.experience_score.toFixed(0)} · Location{' '}
                      {candidate.location_score.toFixed(0)} · Salary {candidate.salary_score.toFixed(0)} · Wording{' '}
                      {candidate.semantic_score.toFixed(0)}
                    </p>
                    {candidate.missing_skills.length > 0 && (
                      <p className="text-muted">Missing: {candidate.missing_skills.join(', ')}</p>
                    )}
                    {candidate.email && <p className="text-ink">{candidate.email}</p>}
                    {candidate.source === 'platform' && candidate.intro_status === 'none' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void askIntro(candidate.id)}
                        className="mt-2 text-[13px] font-medium text-accent"
                      >
                        Request intro
                      </button>
                    )}
                    {candidate.source === 'platform' && candidate.intro_status !== 'none' && (
                      <p className="text-muted mt-1">Intro {candidate.intro_status}</p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
