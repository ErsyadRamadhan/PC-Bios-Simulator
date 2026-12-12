import type { ReactNode, SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';

export interface KbdProps {
  children: ReactNode;
  className?: string;
}

export function Kbd({ children, className = '' }: KbdProps) {
  return (
    <kbd
      className={`inline-flex items-center justify-center whitespace-nowrap shrink-0 px-1.5 h-[19px] text-[10px] leading-none font-semibold app-mono rounded-[2px] bg-white border border-[#A5C3E8] border-b-[2.5px] border-b-[#0046A8] text-[#0B1D3A] shadow-[0_1px_1px_rgba(10,29,61,0.08)] ${className}`.trim()}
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
  neutral: 'bg-[#F4F8FF] border-[#BDD3F0] text-[#334E73]',
  info: 'bg-[#EAF2FF] border-[#8EB6E8] text-[#0046A8]',
  success: 'bg-[#ECFDF5] border-[#6EE7B7] text-[#047857]',
  warning: 'bg-[#FFFBEB] border-[#FCD34D] text-[#B45309]',
  danger: 'bg-[#FEF2F2] border-[#FCA5A5] text-[#B91C1C]',
};

export function StatusBadge({ children, tone = 'neutral', className = '' }: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.5 text-[10px] leading-tight font-semibold app-mono rounded-[2px] border ${BADGE_TONES[tone]} ${className}`.trim()}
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
      ? 'bg-[#DC2626] border-[#991B1B]'
      : tone === 'primary'
        ? 'bg-[#0046A8] border-[#003178]'
        : 'bg-[#059669] border-[#047857]';

  const trackSize = size === 'sm' ? 'w-7 h-4' : 'w-8 h-[18px]';
  const thumbSize = size === 'sm' ? 'size-2.5' : 'size-3';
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
      className={`relative inline-flex items-center shrink-0 rounded-[2px] cursor-pointer border transition-colors duration-120 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B66E4] focus-visible:ring-offset-1 focus-visible:ring-offset-white ${trackSize} ${
        checked ? activeBg : 'bg-[#D6E4F7] border-[#9BBCE8]'
      }`}
    >
      <span
        className={`pointer-events-none inline-block rounded-[1px] bg-white shadow-sm transition-transform duration-120 ease-out ${thumbSize} ${thumbShift}`}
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
  tone?: 'light' | 'dark';
}

export function SegmentedControl<T extends string | number>({
  value,
  options,
  onChange,
  ariaLabel,
  tone = 'light',
}: SegmentedControlProps<T>) {
  const isDark = tone === 'dark';
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className={`inline-flex items-center p-0.5 rounded-[2px] border gap-0.5 ${
        isDark
          ? 'bg-[#05070b] border-white/12'
          : 'bg-[#EAF2FF] border-[#BDD3F0]'
      }`}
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
            className={`px-2.5 h-6.5 text-[11px] rounded-[2px] cursor-pointer transition-[background-color,color] duration-120 ease-out focus-visible:outline-none focus-visible:ring-2 ${
              isDark
                ? active
                  ? 'bg-[#f59e0b] text-[#090c11] font-bold focus-visible:ring-[#fbbf24]'
                  : 'text-[#94a3b8] font-medium hover:text-white hover:bg-white/[0.06] focus-visible:ring-[#fbbf24]'
                : active
                  ? 'bg-[#0046A8] text-white font-medium shadow-[0_1px_2px_rgba(0,43,107,0.25)] focus-visible:ring-[#0B66E4]'
                  : 'text-[#334E73] font-medium hover:text-[#0046A8] hover:bg-white/80 focus-visible:ring-[#0B66E4]'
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
        className={`app-select w-full appearance-none rounded-[2px] bg-white hover:bg-[#F4F8FF] border border-[#B8D0EE] hover:border-[#0B66E4] text-[#0B1D3A] cursor-pointer transition-[background-color,border-color] duration-120 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B66E4] focus-visible:border-[#0046A8] disabled:opacity-45 disabled:cursor-not-allowed ${heightCls} ${className}`.trim()}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="w-3.5 h-3.5 text-[#334E73] pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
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
  dataTestId?: string;
  tone?: 'light' | 'dark';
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
  dataTestId,
  tone = 'light',
}: SliderFieldProps) {
  const isDark = tone === 'dark';
  return (
    <label className="block space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className={`text-[12px] font-medium ${isDark ? 'text-[#e2e8f0]' : 'text-[#0B1D3A]'}`}>
          {label}
        </span>
        <div className="flex items-center gap-2">
          {rightSlot}
          <span
            className={`text-[11px] app-mono font-bold tabular-nums ${
              isDark ? 'text-[#fbbf24]' : 'text-[#0046A8]'
            }`}
          >
            {valueLabel}
          </span>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        data-testid={dataTestId}
        onChange={(e) => onChange(Number(e.target.value))}
        className={
          isDark
            ? 'w-full h-1.5 rounded-[1px] bg-white/12 accent-[#f59e0b] cursor-pointer'
            : 'app-slider'
        }
      />
    </label>
  );
}
