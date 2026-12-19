import { AlertCircle, Inbox, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function LoadingState({ message = 'Loading...' }: { message?: string }) {
  return (
    <div
      className="rc-card flex flex-col items-center justify-center gap-3 px-6 py-12 text-center text-[#5C706A]"
      role="status"
      aria-live="polite"
    >
      <Loader2 className="h-6 w-6 animate-spin text-[#00694E]" />
      <p className="text-[15px]">{message}</p>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rc-card flex flex-col items-center justify-center gap-2.5 px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#EEF3F0] text-[#5C706A]">
        <Inbox className="h-5 w-5" />
      </div>
      <h3 className="text-[16px] font-bold text-[#142E29]">{title}</h3>
      {description && <p className="max-w-[420px] text-[14px] text-[#5C706A]">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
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
    <div
      className="rc-card flex flex-col items-center justify-center gap-3 border-[#FECACA] bg-[#FEF2F2]/60 px-6 py-10 text-center"
      role="alert"
    >
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FEE2E2] text-[#B91C1C]">
        <AlertCircle className="h-5 w-5" />
      </div>
      <p className="max-w-[460px] text-[15px] font-bold text-[#991B1B]">{message}</p>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="mt-1">
          <RefreshCw className="h-4 w-4" />
          Retry
        </Button>
      )}
    </div>
  );
}

export function InlineAlert({
  variant = 'error',
  message,
}: {
  variant?: 'error' | 'success' | 'info';
  message: string;
}) {
  const styles =
    variant === 'success'
      ? 'border-[#B7E4D2] bg-[#EAF7F1] text-[#065F46]'
      : variant === 'info'
        ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1E40AF]'
        : 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]';

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`rounded-[12px] border px-4 py-3 text-[14px] font-medium ${styles}`}
    >
      {message}
    </div>
  );
}
