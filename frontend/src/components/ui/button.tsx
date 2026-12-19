import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[10px] text-[14px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00694E] disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        default: 'bg-[#00694E] text-white hover:bg-[#005740]',
        lime: 'bg-[#CEFC64] text-[#064739] hover:bg-[#c1f44e]',
        outline:
          'border border-[#DCE4DF] bg-white text-[#142E29] hover:bg-[#F4F6F2]',
        dangerOutline:
          'border border-[#DCE4DF] bg-white text-[#B91C1C] hover:bg-[#FEF2F2] hover:border-[#FECACA]',
        danger: 'bg-[#B91C1C] text-white hover:bg-[#991B1B]',
        ghost: 'text-[#142E29] hover:bg-[#EEF3F0]',
      },
      size: {
        default: 'h-[42px] px-5 py-2',
        sm: 'h-[34px] px-3.5 text-[13px] rounded-[9px]',
        lg: 'h-[46px] px-6 text-[15px]',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size, className }))}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

