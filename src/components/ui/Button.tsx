import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'ghost'
  | 'icon'
  | 'destructive'
  | 'destructiveSolid'
  | 'success'
  | 'warning';

export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  children?: ReactNode;
}

const BASE_CLASSES =
  'inline-flex items-center justify-center font-medium select-none whitespace-nowrap shrink-0 cursor-pointer ' +
  'transition-[background-color,border-color,color,transform,opacity] duration-120 ease-out ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B66E4] focus-visible:ring-offset-1 focus-visible:ring-offset-white ' +
  'active:scale-[0.97] disabled:opacity-45 disabled:pointer-events-none disabled:cursor-not-allowed';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#0046A8] hover:bg-[#00388A] active:bg-[#002B6B] text-white ' +
    'border border-[#003178] shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_1px_2px_rgba(0,43,107,0.25)]',
  secondary:
    'bg-white hover:bg-[#EAF2FF] active:bg-[#DCEAFE] text-[#0B1D3A] ' +
    'border border-[#B8D0EE] hover:border-[#0B66E4] shadow-[0_1px_1px_rgba(11,29,58,0.06)]',
  ghost:
    'bg-transparent hover:bg-[#EAF2FF] active:bg-[#DCEAFE] text-[#334E73] hover:text-[#0046A8] ' +
    'border border-transparent',
  icon:
    'bg-transparent hover:bg-[#EAF2FF] active:bg-[#DCEAFE] text-[#334E73] hover:text-[#0046A8] ' +
    'border border-transparent hover:border-[#B8D0EE]',
  destructive:
    'bg-[#FEF2F2] hover:bg-[#FEE2E2] active:bg-[#FECACA] text-[#B91C1C] ' +
    'border border-[#FCA5A5] hover:border-[#DC2626]',
  destructiveSolid:
    'bg-[#DC2626] hover:bg-[#B91C1C] active:bg-[#991B1B] text-white ' +
    'border border-[#991B1B]',
  success:
    'bg-[#ECFDF5] hover:bg-[#D1FAE5] active:bg-[#A7F3D0] text-[#047857] ' +
    'border border-[#6EE7B7] hover:border-[#059669]',
  warning:
    'bg-[#FFFBEB] hover:bg-[#FEF3C7] active:bg-[#FDE68A] text-[#B45309] ' +
    'border border-[#FCD34D] hover:border-[#D97706]',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'h-6 px-2 text-[11px] gap-1 rounded-[2px]',
  sm: 'h-7 px-2.5 text-[11.5px] gap-1.5 rounded-[2px]',
  md: 'h-8.5 px-3.5 text-[12.5px] gap-1.5 rounded-[2px]',
  lg: 'h-10 px-4 text-[13px] gap-2 rounded-[2px]',
};

const ICON_SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'size-6 rounded-[2px]',
  sm: 'size-7 rounded-[2px]',
  md: 'size-8 rounded-[2px]',
  lg: 'size-9 rounded-[2px]',
};

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const sizeClass = variant === 'icon' ? ICON_SIZE_CLASSES[size] : SIZE_CLASSES[size];

  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${BASE_CLASSES} ${VARIANT_CLASSES[variant]} ${sizeClass} ${className}`.trim()}
      {...props}
    >
      {loading && <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
}
