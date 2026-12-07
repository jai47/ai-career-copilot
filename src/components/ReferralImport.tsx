import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { importReferralCsv } from '../api/networks';
import { ApiError } from '../api/client';
import type { ReferralImportResponse } from '../types';

export default function ReferralImport({ onImported }: { onImported?: () => void }) {
  const { token } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ReferralImportResponse | null>(null);

  const onFile = async (file: File | null) => {
    if (!token || !file) return;
    setBusy(true);
    setError(null);
    try {
      const text = await file.text();
      const imported = await importReferralCsv(token, text);
      setResult(imported);
      onImported?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not read that CSV');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="sophisticated-card p-6 space-y-3">
      <h3 className="text-[17px] font-semibold tracking-[-0.02em]">Referral finder</h3>
      <p className="text-[14px] text-muted">
        Export Connections from LinkedIn and upload the CSV. People at companies you already track are saved here
        with a referral draft. You still send it yourself.
      </p>
      <label className="block text-[13px] text-muted" htmlFor="linkedin-csv">
        Connections.csv
        <input
          id="linkedin-csv"
          type="file"
          accept=".csv,text/csv"
          disabled={busy}
          onChange={(e) => void onFile(e.target.files?.[0] ?? null)}
          className="mt-1 block text-[14px]"
        />
      </label>
      {busy && <p className="text-[13px] text-muted">Matching companies…</p>}
      {error && <p className="text-[14px] text-[#b00020]">{error}</p>}
      {result && (
        <div className="space-y-2 text-[14px]">
          <p className="text-ink">
            Read {result.parsed} rows. Saved {result.matched} referral drafts.
          </p>
          <ul className="space-y-2">
            {result.contacts.slice(0, 8).map((contact) => (
              <li key={contact.linkedin_url} className="border border-line rounded-[12px] p-3">
                <p className="font-medium text-ink">
                  {contact.person_name} · {contact.company}
                </p>
                <p className="text-muted mt-1">{contact.message_draft}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
