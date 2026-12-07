import { useEffect, useRef, useState } from 'react';
import { ClipboardPaste, ExternalLink } from 'lucide-react';
import { useAsync } from '../../hooks/useAsync';
import {
  connectMyLlmKey,
  deleteMyLlmKey,
  getMyLlmKeys,
  patchLlmPreference,
} from '../../api/billing';
import { useAuth } from '../../context/AuthContext';
import { LoadingState, ErrorState } from '../ui/AsyncStates';

/** Official pages where the user creates a key. Providers do not offer OAuth for BYOK. */
const KEY_PAGES: { id: string; label: string; href: string }[] = [
  { id: 'anthropic', label: 'Claude', href: 'https://console.anthropic.com/settings/keys' },
  { id: 'openai', label: 'ChatGPT', href: 'https://platform.openai.com/api-keys' },
  { id: 'google', label: 'Gemini', href: 'https://aistudio.google.com/apikey' },
  { id: 'groq', label: 'Groq', href: 'https://console.groq.com/keys' },
  { id: 'deepseek', label: 'DeepSeek', href: 'https://platform.deepseek.com/api_keys' },
];

function guessProviderClient(apiKey: string): string | null {
  const key = apiKey.trim();
  const lower = key.toLowerCase();
  if (lower.startsWith('sk-ant-')) return 'anthropic';
  if (lower.startsWith('gsk_') || lower.startsWith('gsk-')) return 'groq';
  if (key.startsWith('AIza')) return 'google';
  if (lower.startsWith('sk-proj-') || lower.startsWith('sk-svcacct-')) return 'openai';
  if (lower.startsWith('sk-') && key.length >= 40) return 'deepseek';
  if (lower.startsWith('sk-')) return 'openai';
  return null;
}

export default function LLMStatusTab() {
  const { token } = useAuth();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveOk, setSaveOk] = useState<string | null>(null);
  const [draftKey, setDraftKey] = useState('');
  const [hintProvider, setHintProvider] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const { data, loading, error, refetch } = useAsync(
    (signal) => {
      if (!token) return Promise.reject(new Error('Not authenticated'));
      return getMyLlmKeys(token, signal);
    },
    [token],
    Boolean(token),
  );

  useEffect(() => {
    setHintProvider(guessProviderClient(draftKey));
  }, [draftKey]);

  const openKeyPage = (href: string) => {
    window.open(href, '_blank', 'noopener,noreferrer');
    window.setTimeout(() => inputRef.current?.focus(), 300);
  };

  const pasteFromClipboard = async () => {
    setSaveError(null);
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setSaveError('Clipboard is empty. Copy the key from the provider tab first.');
        return;
      }
      setDraftKey(text.trim());
      inputRef.current?.focus();
    } catch {
      setSaveError('Could not read the clipboard. Paste into the box with ⌘V / Ctrl+V.');
      inputRef.current?.focus();
    }
  };

  const handleConnect = async () => {
    if (!token) return;
    const apiKey = draftKey.trim();
    if (!apiKey) {
      setSaveError('Paste an API key first');
      return;
    }
    setSaving(true);
    setSaveError(null);
    setSaveOk(null);
    try {
      const result = await connectMyLlmKey(token, apiKey, hintProvider);
      setDraftKey('');
      setSaveOk(`Connected ${result.provider}. Copilot will prefer that provider.`);
      refetch();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not connect that key');
    } finally {
      setSaving(false);
    }
  };

  const handleRoutingChange = async (providerId: string) => {
    if (!token || !data || providerId === data.preferred_provider) return;
    setSaving(true);
    setSaveError(null);
    try {
      await patchLlmPreference(token, providerId);
      refetch();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save routing');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteKey = async (providerId: string) => {
    if (!token) return;
    setSaving(true);
    setSaveError(null);
    try {
      await deleteMyLlmKey(token, providerId);
      refetch();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Failed to remove key');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState message="Loading API keys…" />;
  if (error) return <ErrorState message={error} onRetry={refetch} />;
  if (!data) return null;

  const byokProviders = data.providers.filter((p) => p.byok_supported);
  const configured = byokProviders.filter((p) => p.configured);
  const detectedLabel =
    hintProvider && byokProviders.find((p) => p.id === hintProvider)?.label;

  return (
    <div className="space-y-5 max-w-xl">
      <p className="text-[14px] text-muted leading-relaxed">
        Claude, ChatGPT, and Gemini do not let third-party apps sign you in for API access. The
        shortest path is: open the provider, copy the key once, paste it here. We detect the
        provider and save it in one step.
      </p>

      <div className="sophisticated-card p-5 space-y-4">
        <div>
          <p className="text-[15px] font-semibold text-ink tracking-[-0.02em]">Connect a key</p>
          <p className="text-[13px] text-muted mt-1">
            Open a provider, create or copy a key, then paste below (or use Paste from clipboard).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {KEY_PAGES.map((page) => (
            <button
              key={page.id}
              type="button"
              onClick={() => openKeyPage(page.href)}
              className="ui-btn-secondary text-[13px]"
            >
              {page.label}
              <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
            </button>
          ))}
        </div>

        <div className="space-y-2">
          <label htmlFor="byok-connect-key" className="text-[13px] font-medium text-muted block">
            Paste API key
          </label>
          <textarea
            id="byok-connect-key"
            ref={inputRef}
            rows={3}
            autoComplete="off"
            spellCheck={false}
            placeholder="sk-ant-… / sk-… / AIza… / gsk_…"
            value={draftKey}
            onChange={(e) => setDraftKey(e.target.value)}
            onPaste={(e) => {
              const text = e.clipboardData.getData('text');
              if (text.trim()) {
                e.preventDefault();
                setDraftKey(text.trim());
              }
            }}
            className="w-full bg-surface border border-line text-ink text-[14px] rounded-[12px] px-3 py-2.5 font-mono focus:outline-none focus:border-accent"
          />
          {detectedLabel && (
            <p className="text-[13px] text-accent font-medium">Detected: {detectedLabel}</p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={saving || !draftKey.trim()}
            onClick={() => void handleConnect()}
            className="ui-btn-primary disabled:opacity-50"
          >
            {saving ? 'Connecting…' : 'Connect'}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void pasteFromClipboard()}
            className="ui-btn-secondary disabled:opacity-50"
          >
            <ClipboardPaste className="w-4 h-4" strokeWidth={1.75} />
            Paste from clipboard
          </button>
        </div>

        {saveOk && <p className="text-[13px] text-accent">{saveOk}</p>}
        {saveError && <p className="text-[13px] text-danger">{saveError}</p>}
      </div>

      {configured.length > 0 && (
        <div className="sophisticated-card p-5 space-y-3">
          <p className="text-[15px] font-semibold text-ink">Connected</p>
          <ul className="space-y-2">
            {configured.map((p) => (
              <li
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-2 text-[14px] border border-line rounded-[12px] px-3 py-2"
              >
                <span>
                  <span className="font-medium text-ink">{p.label}</span>
                  <span className="text-muted"> · ···{p.key_hint}</span>
                  {p.model ? <span className="text-muted"> · {p.model}</span> : null}
                </span>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleDeleteKey(p.id)}
                  className="text-[13px] font-medium text-muted hover:text-danger"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <button
        type="button"
        className="text-[13px] font-medium text-accent"
        onClick={() => setShowAdvanced((v) => !v)}
      >
        {showAdvanced ? 'Hide routing options' : 'Routing options'}
      </button>

      {showAdvanced && (
        <div className="sophisticated-card p-4 space-y-2">
          <label htmlFor="llm-routing" className="text-sm text-ink block">
            How should Copilot call models?
          </label>
          <select
            id="llm-routing"
            value={data.preferred_provider}
            disabled={saving}
            onChange={(e) => void handleRoutingChange(e.target.value)}
            className="w-full bg-surface border border-line text-ink text-sm rounded-xl px-3 py-2"
          >
            <option value="auto">Auto — my keys first, then server LLMs if needed</option>
            <option value="platform">Server LLMs only — charges tokens</option>
            {byokProviders.map((provider) => (
              <option key={provider.id} value={provider.id}>
                Prefer {provider.label}
                {provider.configured ? ` · your key` : ' · add a key above'}
              </option>
            ))}
          </select>
          <p className="text-[11px] text-muted">
            Connecting a key sets preference to that provider. Change it here anytime.
          </p>
        </div>
      )}
    </div>
  );
}
