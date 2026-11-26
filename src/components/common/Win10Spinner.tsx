interface Win10SpinnerProps {
  size?: number;
  className?: string;
}

export function Win10Spinner({ size = 40, className = '' }: Win10SpinnerProps) {
  return (
    <div
      className={`win10-spinner ${className}`}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-label="Loading"
    >
      <div className="win10-spinner-dot" />
      <div className="win10-spinner-dot" />
      <div className="win10-spinner-dot" />
      <div className="win10-spinner-dot" />
      <div className="win10-spinner-dot" />
    </div>
  );
}
