import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ingestInboxReply } from '../api/applications';
import { ApiError } from '../api/client';

export default function InboxPaste({ onUpdated }: { onUpdated?: () => void }) {
  const { token } = useAuth();
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!token || text.trim().length < 10) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const result = await ingestInboxReply(token, text.trim());
      setMessage(result.message);
      if (result.updated) onUpdated?.();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not read that reply');
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="sophisticated-card p-6 space-y-3">
      <h3 className="text-[17px] font-semibold tracking-[-0.02em]">Reply inbox</h3>
      <p className="text-[14px] text-muted">
        Paste a forwarded application email. If it names a company you track, the card moves to interview, offer,
        or rejected. Gmail stays disconnected.
      </p>
      <label className="block text-[13px] text-muted" htmlFor="inbox-paste">
        Forwarded reply
        <textarea
          id="inbox-paste"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          className="mt-1 w-full text-[14px] px-3 py-2 rounded-[12px] border border-line bg-surface"
        />
      </label>
      {error && <p className="text-[14px] text-[#b00020]">{error}</p>}
      {message && <p className="text-[14px] text-ink">{message}</p>}
      <button
        type="submit"
        disabled={busy || text.trim().length < 10}
        className="ui-btn-primary disabled:opacity-50"
      >
        {busy ? 'Reading…' : 'Update tracker'}
      </button>
    </form>
  );
}
