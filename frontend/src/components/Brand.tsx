import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface BrandProps {
  variant?: 'light' | 'dark';
  to?: string;
  className?: string;
}

export function Brand({ variant = 'light', to = '/', className }: BrandProps) {
  const isDark = variant === 'dark';

  return (
    <Link
      to={to}
      className={cn('inline-flex items-center gap-2.5 select-none no-underline', className)}
    >
      <span
        className={cn(
          'flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full text-[21px] font-black italic tracking-tighter',
          isDark ? 'bg-[#CEFC64] text-[#073F34]' : 'bg-[#00694E] text-[#CEFC64]'
        )}
        aria-hidden="true"
      >
        R
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={cn(
            'text-[18px] font-bold tracking-tight',
            isDark ? 'text-white' : 'text-[#142E29]'
          )}
        >
          Rally Court
        </span>
        <span
          className={cn(
            'mt-[3px] text-[9.5px] font-bold tracking-[0.22em]',
            isDark ? 'text-[#A8C8BE]' : 'text-[#4B615B]'
          )}
        >
          BADMINTON
        </span>
      </span>
    </Link>
  );
}
