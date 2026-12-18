interface SparklineProps {
  values: number[];
  width?: number;
  height?: number;
  strokeColor?: string;
}

export function Sparkline({
  values,
  width = 64,
  height = 24,
  strokeColor = '#3D3B37',
}: SparklineProps) {
  if (values.length < 2) {
    return (
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        aria-hidden="true"
        className="shrink-0 opacity-40"
      >
        <line
          x1={2}
          y1={height / 2}
          x2={width - 2}
          y2={height / 2}
          stroke={strokeColor}
          strokeWidth={1.2}
          strokeDasharray="2 2"
        />
      </svg>
    );
  }

  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const padY = 3;
  const padX = 2;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const points = values
    .map((v, idx) => {
      const x = padX + (idx / (values.length - 1)) * innerW;
      const y = padY + innerH - ((v - min) / range) * innerH;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
      className="shrink-0"
    >
      <polyline
        fill="none"
        stroke={strokeColor}
        strokeWidth={1.3}
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}
