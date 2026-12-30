import { AlertCircle, Loader2, Lock } from 'lucide-react';
import { Button } from './Button';

/** Shown until a page has data: a spinner, or the reason it could not load. */
export const PageState = ({ error, reload }: { error?: string; reload: () => void }) => (
  <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4 text-center px-4">
    {error ? (
      <div role="alert" className="flex flex-col items-center gap-4">
        <AlertCircle className="text-red-500" size={36} />
        <p className="text-text font-medium max-w-md">{error}</p>
        <Button variant="outline" onClick={reload}>Try again</Button>
      </div>
    ) : (
      <Loader2 className="animate-spin text-primary" size={40} aria-label="Loading" />
    )}
  </div>
);

export const ErrorNote = ({ children }: { children?: React.ReactNode }) =>
  children ? (
    <p role="alert" className="p-3 bg-red-50 text-red-700 text-sm rounded-xl border border-red-100 flex items-start gap-2">
      <AlertCircle size={16} className="shrink-0 mt-0.5" /> <span>{children}</span>
    </p>
  ) : null;

export const ReadOnlyNote = ({ name }: { name: string }) => (
  <p role="status" className="px-4 md:px-8 py-2.5 bg-amber-50 text-amber-900 text-sm font-medium border-b border-amber-200 flex items-center gap-2">
    <Lock size={14} className="shrink-0" /> <span>{name} is read-only. You can view it, not change it.</span>
  </p>
);
