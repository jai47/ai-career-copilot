import { AlertCircle, Loader2 } from 'lucide-react';

export function LoadingState({ message = 'Loading…' }: { message?: string }) {
  return (
    <div className="py-10" role="status" aria-live="polite">
      <span className="sr-only">{message}</span>
      <div className="space-y-3" aria-hidden>
        <div className="h-4 w-2/5 rounded-full bg-line/80 animate-pulse" />
        <div className="h-16 rounded-[14px] bg-surface border border-line animate-pulse" />
        <div className="h-16 rounded-[14px] bg-surface border border-line animate-pulse" />
      </div>
      <p className="mt-3 inline-flex items-center gap-2 text-[13px] text-muted">
        <Loader2 className="w-3.5 h-3.5 animate-spin" strokeWidth={1.75} />
        {message}
      </p>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center" role="alert">
      <AlertCircle className="w-5 h-5 mb-3 text-danger" strokeWidth={1.75} />
      <p className="text-[15px] text-ink max-w-md">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="ui-btn-primary mt-5">
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({ title, message }: { title?: string; message: string }) {
  return (
    <div className="text-center px-6 py-10 border border-dashed border-line rounded-[16px] bg-surface">
      {title ? <p className="text-[15px] font-medium text-ink">{title}</p> : null}
      <p className={`text-[14px] text-muted leading-relaxed ${title ? 'mt-1' : ''}`}>{message}</p>
    </div>
  );
}

export function InlineAlert({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="text-[14px] text-danger bg-danger-soft border border-danger/20 px-4 py-3 rounded-[12px]"
    >
      {message}
    </div>
  );
}
