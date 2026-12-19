import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export default function Toast({ notice, onDismiss }) {
  if (!notice?.message) return null;
  const isError = notice.type === 'error';

  return (
    <div
      className={`mb-4 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
        isError
          ? 'border-red-200 bg-red-50 text-red-800'
          : 'border-emerald-200 bg-emerald-50 text-emerald-800'
      }`}
      role="status"
    >
      <div className="flex items-center gap-2.5">
        {isError ? (
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
        ) : (
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
        )}
        <span className="font-medium">{notice.message}</span>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-md p-1 opacity-70 hover:opacity-100"
          aria-label="Dismiss message"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
