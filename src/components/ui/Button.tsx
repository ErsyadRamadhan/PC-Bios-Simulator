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
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f07b3f] focus-visible:ring-offset-1 focus-visible:ring-offset-[#161614] ' +
  'active:scale-[0.97] disabled:opacity-45 disabled:pointer-events-none disabled:cursor-not-allowed';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[#b8400c] hover:bg-[#a33608] active:bg-[#8c2d06] text-white ' +
    'border border-[#d65a24]/50 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]',
  secondary:
    'bg-[#21211e] hover:bg-[#2a2a26] active:bg-[#32322d] text-[#f2f1ec] ' +
    'border border-[#3a3a34] hover:border-[#4c4c44]',
  ghost:
    'bg-transparent hover:bg-[#262622] active:bg-[#2f2f2a] text-[#b5b3a8] hover:text-[#f2f1ec] ' +
    'border border-transparent',
  icon:
    'bg-transparent hover:bg-[#262622] active:bg-[#2f2f2a] text-[#b5b3a8] hover:text-[#f2f1ec] ' +
    'border border-transparent hover:border-[#3a3a34]',
  destructive:
    'bg-[#1f1514] hover:bg-[#2a1a18] active:bg-[#331f1c] text-[#f28b82] ' +
    'border border-[#5c2b27] hover:border-[#7d3933]',
  destructiveSolid:
    'bg-[#b92d25] hover:bg-[#9e251e] active:bg-[#851e18] text-white ' +
    'border border-[#dc4b42]/40',
  success:
    'bg-[#141d17] hover:bg-[#19261d] active:bg-[#1f3024] text-[#7ad998] ' +
    'border border-[#2b4d36] hover:border-[#3b694a]',
  warning:
    'bg-[#1f1b13] hover:bg-[#292317] active:bg-[#332b1c] text-[#f5c469] ' +
    'border border-[#574525] hover:border-[#735c32]',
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
