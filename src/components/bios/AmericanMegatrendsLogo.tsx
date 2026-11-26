interface AmericanMegatrendsLogoProps {
  compact?: boolean;
}

/**
 * Authentic American Megatrends red striped pyramid emblem + stacked white serif wordmark.
 */
export function AmericanMegatrendsLogo({ compact = false }: AmericanMegatrendsLogoProps) {
  const svgW = compact ? 156 : 196;
  const svgH = compact ? 74 : 92;

  return (
    <div className="inline-flex items-center gap-4 select-none">
      <svg
        width={svgW}
        height={svgH}
        viewBox="0 0 200 94"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <clipPath id="ami-pyramid-clip">
            <polygon points="100,2 196,91 4,91" />
          </clipPath>
        </defs>

        <g clipPath="url(#ami-pyramid-clip)">
          {/* 10 crisp horizontal scanline crimson bars separated by sharp black gaps */}
          {Array.from({ length: 10 }, (_, idx) => (
            <rect
              key={idx}
              x={0}
              y={idx * 9.2 + 0.6}
              width={200}
              height={5.6}
              fill="#e11428"
            />
          ))}

          {/* Shaded inner left-diagonal facet for authentic AMIBIOS ribbon depth */}
          <polygon points="100,22 72,91 42,91" fill="#8f0d1b" opacity="0.72" />
        </g>

        {/* Signature dark central ribbon chevron cutout */}
        <polygon points="100,45 129,88 112,88 100,68 88,88 71,88" fill="#000000" />
        <polygon points="100,71 114,91 86,91" fill="#e11428" />
        <polygon points="100,77 108,91 92,91" fill="#000000" />
      </svg>

      <div
        className={`font-bold text-[#f8fafc] tracking-[-0.015em] ${
          compact ? 'text-[34px]' : 'text-[42px]'
        }`}
        style={{
          fontFamily: 'Georgia, "Times New Roman", Times, serif',
          lineHeight: 0.94,
        }}
      >
        <div>American</div>
        <div>Megatrends</div>
      </div>
    </div>
  );
}
