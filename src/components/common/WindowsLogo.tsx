interface WindowsLogoProps {
  size?: number;
  color?: string;
  className?: string;
}

export function WindowsLogo({ size = 84, color = '#00a4ef', className = '' }: WindowsLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 88 88"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path d="M0 12.402L35.687 7.542V41.958H0V12.402Z" fill={color} />
      <path d="M39.969 6.956L87.314 0V41.958H39.969V6.956Z" fill={color} />
      <path d="M0 46.042H35.687V80.458L0 75.598V46.042Z" fill={color} />
      <path d="M39.969 46.042H87.314V88L39.969 81.044V46.042Z" fill={color} />
    </svg>
  );
}
