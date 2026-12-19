import { cn } from '@/lib/utils';

type BadgeTone = 'yellow' | 'blue' | 'green' | 'red' | 'neutral';

function resolveTone(status: string): BadgeTone {
  switch (status) {
    case 'Pending':
    case 'Late':
      return 'yellow';
    case 'Confirmed':
      return 'blue';
    case 'Completed':
    case 'Active':
    case 'Free':
    case 'Awaiting Review':
    case 'Awaiting review':
    case 'Approved':
    case 'Paid':
      return 'green';
    case 'Cancelled':
    case 'Rejected':
    case 'Declined':
    case 'Under Maintenance':
    case 'Maintenance':
      return 'red';
    case 'Inactive':
    case 'Unpaid':
    default:
      return 'neutral';
  }
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  yellow: 'bg-[#FEF3C7] text-[#92400E]',
  blue: 'bg-[#DBEAFE] text-[#1D4ED8]',
  green: 'bg-[#DFF2EA] text-[#00694E]',
  red: 'bg-[#FEE2E2] text-[#B91C1C]',
  neutral: 'bg-[#E9EFEA] text-[#3E544E]',
};

function formatStatusLabel(status: string): string {
  if (status === 'Under Maintenance') return 'Maintenance';
  if (status === 'Awaiting Review') return 'Awaiting review';
  return status;
}

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const tone = resolveTone(status);
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-3 py-1 text-[12px] font-bold whitespace-nowrap',
        TONE_CLASSES[tone],
        className
      )}
    >
      {formatStatusLabel(status)}
    </span>
  );
}
