import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
    {
        variants: {
            variant: {
                default: 'bg-[#14213D] text-white hover:bg-[#1E2F54]',
                accent: 'bg-[#C2410C] text-white hover:bg-[#9A3412]',
                outline: 'border border-slate-300 bg-white text-[#14213D] hover:bg-slate-50',
                secondary: 'bg-slate-100 text-[#14213D] hover:bg-slate-200',
                ghost: 'text-[#14213D] hover:bg-slate-100',
                destructive: 'bg-[#B91C1C] text-white hover:bg-[#991B1B]',
            },
            size: {
                default: 'min-h-[44px] px-4 py-2 sm:min-h-[40px]',
                sm: 'min-h-[38px] rounded-md px-3 text-xs',
                lg: 'min-h-[44px] rounded-md px-6',
                icon: 'h-10 w-10',
            },
        },
        defaultVariants: {
            variant: 'default',
            size: 'default',
        },
    },
);

export interface ButtonProps
    extends React.ButtonHTMLAttributes<HTMLButtonElement>,
        VariantProps<typeof buttonVariants> {
    asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant, size, asChild = false, ...props }, ref) => {
        const Comp = asChild ? Slot : 'button';
        return (
            <Comp
                className={cn(buttonVariants({ variant, size, className }))}
                ref={ref}
                {...props}
            />
        );
    },
);
Button.displayName = 'Button';

export { Button, buttonVariants };
