import * as React from 'react';
import { cn } from '@/lib/utils';

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'text', ...props }, ref) => {
    return (
      <input
        type={type}
        ref={ref}
        className={cn(
          'flex h-[44px] w-full rounded-[10px] border border-[#DCE4DF] bg-white px-3.5 py-2 text-[15px] text-[#142E29] placeholder:text-[#869691] transition-colors focus-visible:border-[#00694E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00694E]/20 disabled:cursor-not-allowed disabled:bg-[#F4F6F2] disabled:opacity-70',
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

