import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getApplyProfile, updateApplyProfile } from '../api/users';
import { ApiError } from '../api/client';

export default function ApplyProfileCard() {
  const { token } = useAuth();
  const [phone, setPhone] = useState('');
  const [linkedin, setLinkedin] = useState('');
  const [website, setWebsite] = useState('');
  const [city, setCity] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    getApplyProfile(token)
      .then((profile) => {
        if (cancelled) return;
        setPhone(profile.phone);
        setLinkedin(profile.linkedin_url);
        setWebsite(profile.website);
        setCity(profile.city);
      })
      .catch(() => {
        if (!cancelled) setError('Could not load autofill details.');
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await updateApplyProfile(token, {
        phone,
        linkedin_url: linkedin,
        website,
        city,
      });
      setMessage('Autofill details saved. The extension uses these on Greenhouse and Lever.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(event) => void save(event)} className="sophisticated-card p-6 space-y-3 mt-6">
      <h3 className="text-[17px] font-semibold tracking-[-0.02em]">Application autofill</h3>
      <p className="text-[13px] text-muted">
        Name and email come from this account. Phone, LinkedIn, website, and city are typed into labelled
        Greenhouse and Lever fields. The extension does not press submit.
      </p>
      <label className="block text-[13px] text-muted" htmlFor="apply-phone">
        Phone
        <input
          id="apply-phone"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="mt-1 w-full max-w-md text-[14px] px-3 py-2 rounded-[12px] border border-line bg-surface"
        />
      </label>
      <label className="block text-[13px] text-muted" htmlFor="apply-linkedin">
        LinkedIn URL
        <input
          id="apply-linkedin"
          value={linkedin}
          onChange={(e) => setLinkedin(e.target.value)}
          className="mt-1 w-full max-w-md text-[14px] px-3 py-2 rounded-[12px] border border-line bg-surface"
        />
      </label>
      <label className="block text-[13px] text-muted" htmlFor="apply-website">
        Website
        <input
          id="apply-website"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          className="mt-1 w-full max-w-md text-[14px] px-3 py-2 rounded-[12px] border border-line bg-surface"
        />
      </label>
      <label className="block text-[13px] text-muted" htmlFor="apply-city">
        City
        <input
          id="apply-city"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          className="mt-1 w-full max-w-md text-[14px] px-3 py-2 rounded-[12px] border border-line bg-surface"
        />
      </label>
      {error && <p className="text-[14px] text-[#b00020]">{error}</p>}
      {message && <p className="text-[14px] text-ink">{message}</p>}
      <button
        type="submit"
        disabled={saving}
        className="ui-btn-primary disabled:opacity-50"
      >
        {saving ? 'Saving…' : 'Save autofill details'}
      </button>
    </form>
  );
}
