import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useProfile } from '../../context/ProfileContext';
import { updateProfile } from '../../api/users';
import { ApiError } from '../../api/client';
import { COUNTRY_OPTIONS, SALARY_CURRENCIES, TARGET_ROLES } from '../../constants';
import FilterChipGroup from '../ui/FilterChipGroup';

export default function ProfileTab() {
  const { token } = useAuth();
  const { profile, refetchProfile } = useProfile();

  const [nationality, setNationality] = useState('');
  const [preferredCountries, setPreferredCountries] = useState<string[]>([]);
  const [preferredRoles, setPreferredRoles] = useState<string[]>([]);
  const [preferredLocations, setPreferredLocations] = useState('');
  const [prefersRemote, setPrefersRemote] = useState(false);
  const [salaryMin, setSalaryMin] = useState('');
  const [salaryMax, setSalaryMax] = useState('');
  const [salaryCurrency, setSalaryCurrency] = useState('USD');
  const [yearsExperience, setYearsExperience] = useState('');
  const [scoreThreshold, setScoreThreshold] = useState(40);
  const [notifyDigest, setNotifyDigest] = useState(true);
  const [notifyFollowup, setNotifyFollowup] = useState(true);
  const [watchedCompanies, setWatchedCompanies] = useState('');
  const [alertMinScore, setAlertMinScore] = useState(70);
  const [alertWebhook, setAlertWebhook] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!profile) return;
    setNationality(profile.nationality ?? '');
    setPreferredCountries(profile.preferred_countries ?? []);
    setPreferredRoles(profile.preferred_roles ?? []);
    setPreferredLocations((profile.preferred_locations ?? []).join(', '));
    setPrefersRemote(profile.prefers_remote);
    setSalaryMin(profile.salary_range_min != null ? String(profile.salary_range_min) : '');
    setSalaryMax(profile.salary_range_max != null ? String(profile.salary_range_max) : '');
    setSalaryCurrency(profile.salary_currency ?? 'USD');
    setYearsExperience(profile.years_experience != null ? String(profile.years_experience) : '');
    setScoreThreshold(profile.score_warning_threshold ?? 40);
    setNotifyDigest(profile.notify_digest_email ?? true);
    setNotifyFollowup(profile.notify_followup_email ?? true);
    setWatchedCompanies((profile.watched_companies ?? []).join('\n'));
    setAlertMinScore(profile.alert_min_score ?? 70);
    setAlertWebhook(profile.alert_webhook_url ?? '');
  }, [profile]);

  const countryOptions = Object.entries(COUNTRY_OPTIONS).map(([value, label]) => ({ value, label }));
  const roleOptions = TARGET_ROLES.map((role) => ({ value: role, label: role }));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await updateProfile(token, {
        nationality: nationality || null,
        preferred_countries: preferredCountries,
        preferred_roles: preferredRoles,
        preferred_locations: preferredLocations
          .split(',')
          .map((city) => city.trim())
          .filter(Boolean),
        prefers_remote: prefersRemote,
        salary_range_min: salaryMin ? Number(salaryMin) : null,
        salary_range_max: salaryMax ? Number(salaryMax) : null,
        salary_currency: salaryCurrency,
        years_experience: yearsExperience ? Number(yearsExperience) : null,
        score_warning_threshold: scoreThreshold,
        notify_digest_email: notifyDigest,
        notify_followup_email: notifyFollowup,
        watched_companies: watchedCompanies
          .split('\n')
          .map((name) => name.trim())
          .filter(Boolean),
        alert_min_score: alertMinScore,
        alert_webhook_url: alertWebhook.trim() || null,
      });
      await refetchProfile();
      setMessage('Preferences saved.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleThresholdChange = async (value: number) => {
    setScoreThreshold(value);
    if (!token) return;
    try {
      await updateProfile(token, { score_warning_threshold: value });
      await refetchProfile();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to save threshold');
    }
  };

  if (!profile) return <p className="text-xs text-muted">Loading profile…</p>;

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-2xl">
      <div className="text-xs text-muted">
        Signed in as <span className="text-ink">{profile.name}</span> ({profile.email})
      </div>

      {message && (
        <div className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-xl">
          {message}
        </div>
      )}
      {error && (
        <div className="text-xs text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-xl">
          {error}
        </div>
      )}

      <div>
        <label className="text-[14px] font-medium text-muted block mb-1">
          Nationality (ISO-2)
        </label>
        <select
          value={nationality}
          onChange={(e) => setNationality(e.target.value)}
          className="w-full bg-canvas border border-line rounded-xl px-3 py-2 text-xs"
        >
          <option value="">—</option>
          {Object.entries(COUNTRY_OPTIONS).map(([code, name]) => (
            <option key={code} value={code}>
              {code} — {name}
            </option>
          ))}
        </select>
      </div>

      <FilterChipGroup
        label="Preferred countries"
        options={countryOptions}
        selected={preferredCountries}
        onChange={setPreferredCountries}
      />

      <FilterChipGroup
        label="Preferred roles"
        options={roleOptions}
        selected={preferredRoles}
        onChange={setPreferredRoles}
      />

      <div>
        <label className="text-[14px] font-medium text-muted block mb-1">
          Preferred cities
        </label>
        <input
          type="text"
          value={preferredLocations}
          onChange={(e) => setPreferredLocations(e.target.value)}
          placeholder="Pune, Bangalore"
          className="w-full bg-canvas border border-line rounded-xl px-3 py-2 text-xs"
        />
        <p className="text-[10px] text-muted mt-1">
          Comma-separated. Seeded from your resume and used to search locally — jobs in these
          cities (and their commuter towns) rank above onsite roles elsewhere.
        </p>
      </div>

      <label className="flex items-center gap-2 text-xs cursor-pointer">
        <input
          type="checkbox"
          checked={prefersRemote}
          onChange={(e) => setPrefersRemote(e.target.checked)}
          className="accent-accent"
        />
        Prefer remote roles
      </label>

      <div>
        <div className="flex justify-between items-baseline mb-2">
          <p className="text-[14px] font-medium text-muted">
            Low-match warning threshold
          </p>
          <span className="text-xs font-mono text-accent">{scoreThreshold}</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={scoreThreshold}
          onChange={(e) => void handleThresholdChange(Number(e.target.value))}
          className="w-full max-w-md accent-accent"
        />
        <p className="text-[10px] text-muted mt-1">
          Opportunities below this score show an amber &quot;Low match — consider skipping&quot;
          warning. Grade bands: A ≥85 · B ≥70 · C ≥55 · D ≥40 · F &lt;40.
        </p>
      </div>

      <div className="space-y-2">
        <p className="text-[14px] font-medium text-muted">Email notifications</p>
        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={notifyDigest}
            onChange={(e) => setNotifyDigest(e.target.checked)}
            className="accent-accent"
          />
          Daily digest emails
        </label>
        <label className="flex items-center gap-2 text-xs cursor-pointer">
          <input
            type="checkbox"
            checked={notifyFollowup}
            onChange={(e) => setNotifyFollowup(e.target.checked)}
            className="accent-accent"
          />
          Follow-up reminder emails
        </label>
        <p className="text-[10px] text-muted">In-app notifications are always enabled.</p>
      </div>

      <div className="space-y-2">
        <label className="text-[14px] font-medium text-muted block" htmlFor="alert-min-score">
          Alert score {alertMinScore}
        </label>
        <input
          id="alert-min-score"
          type="range"
          min={0}
          max={100}
          step={1}
          value={alertMinScore}
          onChange={(e) => setAlertMinScore(Number(e.target.value))}
          className="w-full max-w-md accent-accent"
        />
        <p className="text-[10px] text-muted">
          A newly scored job at or above this score sends an in-app alert, and an email when
          daily digest email is on.
        </p>
        <label className="text-[14px] font-medium text-muted block" htmlFor="alert-webhook">
          Alert webhook
        </label>
        <input
          id="alert-webhook"
          type="url"
          value={alertWebhook}
          onChange={(e) => setAlertWebhook(e.target.value)}
          placeholder="https://…"
          className="w-full max-w-md rounded-lg border border-line bg-surface px-3 py-2 text-[13px]"
        />
        <p className="text-[10px] text-muted">
          Optional HTTPS endpoint for a Telegram bot, WhatsApp bridge, or any other receiver.
        </p>
      </div>

      <div className="space-y-2">
        <label className="text-[14px] font-medium text-muted block" htmlFor="watched-companies">
          Target companies
        </label>
        <textarea
          id="watched-companies"
          value={watchedCompanies}
          onChange={(e) => setWatchedCompanies(e.target.value)}
          rows={4}
          placeholder={"One company per line\nStripe\nNotion"}
          className="w-full max-w-md rounded-lg border border-line bg-surface px-3 py-2 text-[13px]"
        />
        <p className="text-[10px] text-muted">
          The nightly search checks Greenhouse, Lever, and Ashby for these names. If the
          public board slug differs from the company name, enter the slug (for example stripe).
          Up to 25 companies.
        </p>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <div>
          <label className="text-[14px] font-medium text-muted block mb-1">
            Salary min
          </label>
          <input
            type="number"
            value={salaryMin}
            onChange={(e) => setSalaryMin(e.target.value)}
            className="w-full bg-canvas border border-line rounded-xl px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="text-[14px] font-medium text-muted block mb-1">
            Salary max
          </label>
          <input
            type="number"
            value={salaryMax}
            onChange={(e) => setSalaryMax(e.target.value)}
            className="w-full bg-canvas border border-line rounded-xl px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="text-[14px] font-medium text-muted block mb-1">
            Currency
          </label>
          <select
            value={salaryCurrency}
            onChange={(e) => setSalaryCurrency(e.target.value)}
            className="w-full bg-canvas border border-line rounded-xl px-3 py-2 text-xs"
          >
            {SALARY_CURRENCIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="text-[14px] font-medium text-muted block mb-1">
          Years of experience
        </label>
        <input
          type="number"
          min={0}
          value={yearsExperience}
          onChange={(e) => setYearsExperience(e.target.value)}
          className="w-full max-w-xs bg-canvas border border-line rounded-xl px-3 py-2 text-xs"
        />
      </div>

      {profile.parsed_skills.length > 0 && (
        <div>
          <p className="text-[14px] font-medium text-muted mb-2">
            Parsed skills (read-only — from resume)
          </p>
          <div className="flex flex-wrap gap-1">
            {profile.parsed_skills.map((s) => (
              <span key={s} className="px-2 py-0.5 text-[10px] bg-soft border border-line rounded-xl">
                {s}
              </span>
            ))}
          </div>
        </div>
      )}

      <button
        type="submit"
        disabled={saving}
        className="px-5 py-2 bg-accent hover:bg-accent-hover text-white text-[14px] font-medium rounded-full px-5 py-2.5 cursor-pointer disabled:opacity-50"
      >
        {saving ? 'Saving…' : 'Save preferences'}
      </button>
    </form>
  );
}
