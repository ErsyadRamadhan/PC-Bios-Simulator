import type { ReactNode, SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';

export interface KbdProps {
  children: ReactNode;
  className?: string;
}

export function Kbd({ children, className = '' }: KbdProps) {
  return (
    <kbd
      className={`inline-flex items-center justify-center px-1.5 h-[18px] text-[10px] leading-none font-medium app-mono rounded-[4px] bg-white/[0.06] border border-white/[0.12] text-[#cbd5e1] ${className}`.trim()}
    >
      {children}
    </kbd>
  );
}

export interface StatusBadgeProps {
  children: ReactNode;
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  className?: string;
}

const BADGE_TONES: Record<NonNullable<StatusBadgeProps['tone']>, string> = {
  neutral: 'bg-white/[0.05] border-white/[0.1] text-[#b4bccb]',
  info: 'bg-[#3b82f6]/[0.12] border-[#3b82f6]/25 text-[#93c5fd]',
  success: 'bg-[#22c55e]/[0.12] border-[#22c55e]/25 text-[#86efac]',
  warning: 'bg-[#f59e0b]/[0.12] border-[#f59e0b]/25 text-[#fcd34d]',
  danger: 'bg-[#ef4444]/[0.12] border-[#ef4444]/25 text-[#fca5a5]',
};

export function StatusBadge({ children, tone = 'neutral', className = '' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.5 text-[10px] leading-tight font-medium rounded-[5px] border ${BADGE_TONES[tone]} ${className}`.trim()}
    >
      {children}
    </span>
  );
}

export interface ToggleSwitchProps {
  checked: boolean;
  onChange: () => void;
  ariaLabel?: string;
  dataTestId?: string;
  tone?: 'primary' | 'success' | 'danger';
  size?: 'sm' | 'md';
}

export function ToggleSwitch({
  checked,
  onChange,
  ariaLabel,
  dataTestId,
  tone = 'success',
  size = 'md',
}: ToggleSwitchProps) {
  const activeBg =
    tone === 'danger'
      ? 'bg-[#dc2626]'
      : tone === 'primary'
        ? 'bg-[#2563eb]'
        : 'bg-[#16a34a]';

  const trackSize = size === 'sm' ? 'w-7 h-4' : 'w-8 h-[18px]';
  const thumbSize = size === 'sm' ? 'size-3' : 'size-3.5';
  const thumbShift =
    size === 'sm'
      ? checked
        ? 'translate-x-3.5'
        : 'translate-x-0.5'
      : checked
        ? 'translate-x-4'
        : 'translate-x-0.5';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      data-testid={dataTestId}
      onClick={onChange}
      className={`relative inline-flex items-center shrink-0 rounded-full cursor-pointer border transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b82f6]/60 focus-visible:ring-offset-1 focus-visible:ring-offset-[#11141b] ${trackSize} ${
        checked ? `${activeBg} border-transparent` : 'bg-white/[0.12] border-white/[0.1]'
      }`}
    >
      <span
        className={`pointer-events-none inline-block rounded-full bg-white shadow-sm transition-transform duration-150 ease-out ${thumbSize} ${thumbShift}`}
      />
    </button>
  );
}

export interface SegmentedOption<T extends string | number> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string | number> {
  value: T;
  options: readonly SegmentedOption<T>[];
  onChange: (value: T) => void;
  ariaLabel?: string;
}

export function SegmentedControl<T extends string | number>({
  value,
  options,
  onChange,
  ariaLabel,
}: SegmentedControlProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="inline-flex items-center p-0.5 rounded-[7px] bg-[#0c0e13] border border-white/[0.09] gap-0.5"
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={String(opt.value)}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={`px-2.5 h-6.5 text-[11.5px] font-medium rounded-[5px] cursor-pointer transition-[background-color,color,box-shadow] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b82f6]/60 ${
              active
                ? 'bg-[#2563eb] text-white shadow-[0_1px_2px_rgba(0,0,0,0.35)]'
                : 'text-[#9aa3b2] hover:text-[#e6eaf0] hover:bg-white/[0.04]'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export interface SelectFieldProps
  extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  size?: 'sm' | 'md';
}

export function SelectField({ size = 'md', className = '', children, ...props }: SelectFieldProps) {
  const heightCls = size === 'sm' ? 'h-7 pl-2.5 pr-7 text-[11.5px]' : 'h-8.5 pl-3 pr-8 text-[12px]';
  return (
    <div className="relative w-full">
      <select
        className={`w-full appearance-none rounded-[6px] bg-[#0d1016] hover:bg-[#121620] border border-white/[0.12] hover:border-white/[0.2] text-[#f3f5f8] cursor-pointer transition-[background-color,border-color] duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b82f6]/55 focus-visible:border-[#3b82f6] disabled:opacity-45 disabled:cursor-not-allowed ${heightCls} ${className}`.trim()}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="w-3.5 h-3.5 text-[#8a94a6] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
        aria-hidden="true"
      />
    </div>
  );
}

export interface SliderFieldProps {
  label: string;
  valueLabel: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
  rightSlot?: ReactNode;
}

export function SliderField({
  label,
  valueLabel,
  min,
  max,
  step,
  value,
  onChange,
  rightSlot,
}: SliderFieldProps) {
  return (
    <label className="block space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12.5px] text-[#d3d9e3] font-medium">{label}</span>
        <div className="flex items-center gap-2">
          {rightSlot}
          <span className="text-[11.5px] app-mono text-[#93c5fd]">{valueLabel}</span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="app-slider"
      />
    </label>
  );
}
