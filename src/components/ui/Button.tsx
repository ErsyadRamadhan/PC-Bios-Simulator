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
  'transition-[background-color,border-color,color,transform,opacity] duration-150 ease-out ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b82f6]/60 focus-visible:ring-offset-1 focus-visible:ring-offset-[#11141b] ' +
  'active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none disabled:cursor-not-allowed';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#2563eb] hover:bg-[#1d4ed8] active:bg-[#1e40af] text-white ' +
    'border border-white/10 shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_1px_2px_rgba(0,0,0,0.35)]',
  secondary:
    'bg-[#1c212c] hover:bg-[#242a38] active:bg-[#2b3242] text-[#e6eaf0] ' +
    'border border-white/[0.11] hover:border-white/[0.18] shadow-[0_1px_2px_rgba(0,0,0,0.28)]',
  ghost:
    'bg-transparent hover:bg-white/[0.07] active:bg-white/[0.11] text-[#a1a9b8] hover:text-[#f3f5f8] ' +
    'border border-transparent',
  icon:
    'bg-transparent hover:bg-white/[0.08] active:bg-white/[0.12] text-[#9aa3b2] hover:text-[#f3f5f8] ' +
    'border border-transparent hover:border-white/[0.08]',
  destructive:
    'bg-[#ef4444]/[0.11] hover:bg-[#ef4444]/[0.18] active:bg-[#ef4444]/[0.24] text-[#fca5a5] hover:text-[#fecaca] ' +
    'border border-[#ef4444]/25 hover:border-[#ef4444]/40',
  destructiveSolid:
    'bg-[#dc2626] hover:bg-[#b91c1c] active:bg-[#991b1b] text-white ' +
    'border border-white/10 shadow-[0_1px_2px_rgba(0,0,0,0.35)]',
  success:
    'bg-[#22c55e]/[0.13] hover:bg-[#22c55e]/[0.2] active:bg-[#22c55e]/[0.26] text-[#86efac] hover:text-[#bbf7d0] ' +
    'border border-[#22c55e]/28 hover:border-[#22c55e]/45',
  warning:
    'bg-[#f59e0b]/[0.12] hover:bg-[#f59e0b]/[0.19] active:bg-[#f59e0b]/[0.25] text-[#fcd34d] hover:text-[#fde68a] ' +
    'border border-[#f59e0b]/28 hover:border-[#f59e0b]/45',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'h-6 px-2 text-[11px] gap-1 rounded-[5px]',
  sm: 'h-7 px-2.5 text-[11.5px] gap-1.5 rounded-[6px]',
  md: 'h-8.5 px-3.5 text-[12.5px] gap-1.5 rounded-[7px]',
  lg: 'h-10 px-4 text-[13px] gap-2 rounded-[8px]',
};

const ICON_SIZE_CLASSES: Record<ButtonSize, string> = {
  xs: 'size-6 rounded-[5px]',
  sm: 'size-7 rounded-[6px]',
  md: 'size-8 rounded-[7px]',
  lg: 'size-9 rounded-[8px]',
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
