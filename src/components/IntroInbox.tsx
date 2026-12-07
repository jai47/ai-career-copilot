import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { acceptIntro, declineIntro, getFeatureFlags, listMyIntros } from '../api/recruiter';
import type { CandidateIntro } from '../types';

export default function IntroInbox() {
  const { token } = useAuth();
  const [items, setItems] = useState<CandidateIntro[]>([]);

  const load = async () => {
    if (!token) return;
    const flags = await getFeatureFlags();
    if (!flags.recruiter_mode) {
      setItems([]);
      return;
    }
    setItems(await listMyIntros(token));
  };

  useEffect(() => {
    void load().catch(() => setItems([]));
  }, [token]);

  if (items.length === 0) return null;

  const decide = async (id: string, accept: boolean) => {
    if (!token) return;
    if (accept) await acceptIntro(token, id);
    else await declineIntro(token, id);
    await load();
  };

  return (
    <section className="sophisticated-card p-6 space-y-3">
      <h3 className="text-[17px] font-semibold">Introduction requests</h3>
      <p className="text-[14px] text-muted">
        Accepting shares your name and email with that organisation. Declining stays silent.
      </p>
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={item.id} className="border border-line rounded-[12px] p-3 text-[14px]">
            <p className="font-medium text-ink">
              {item.org_name} · {item.role_title}
            </p>
            <p className="text-muted">
              {item.location || 'Location not stated'}
              {item.salary_min != null ? ` · ${item.salary_currency || 'USD'} ${item.salary_min}` : ''}
            </p>
            <div className="flex gap-2 mt-2">
              <button type="button" onClick={() => void decide(item.id, true)} className="text-[13px] font-medium text-accent">
                Accept
              </button>
              <button type="button" onClick={() => void decide(item.id, false)} className="text-[13px] font-medium text-muted">
                Decline
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
