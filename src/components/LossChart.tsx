interface LossPoint {
  round: number;
  loss: number;
}

interface LossChartProps {
  history: LossPoint[];
}

export function LossChart({ history }: LossChartProps) {
  const width = 460;
  const height = 160;
  const padLeft = 42;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 30;

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxRound = Math.max(10, history[history.length - 1]?.round ?? 10);
  const maxLoss = 1.0;

  const toX = (round: number) => padLeft + (round / maxRound) * plotW;
  const toY = (loss: number) => padTop + (1 - Math.min(maxLoss, Math.max(0, loss)) / maxLoss) * plotH;

  const pathData = history
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${toX(pt.round).toFixed(1)} ${toY(pt.loss).toFixed(1)}`)
    .join(' ');

  const areaData =
    history.length > 1
      ? `${pathData} L ${toX(history[history.length - 1].round).toFixed(1)} ${(padTop + plotH).toFixed(1)} L ${toX(history[0].round).toFixed(1)} ${(padTop + plotH).toFixed(1)} Z`
      : '';

  const latest = history[history.length - 1];

  return (
    <div id="error-curve" className="rounded-xl border border-[#E2E8F0] bg-white p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[#0F172A]">Error Over Training Rounds</h3>
          <p className="text-xs text-[#64748B]">Lower means smarter guesses. Watch the line drop as you tweak knobs.</p>
        </div>
        {latest && (
          <div className="text-right font-mono text-xs tabular-nums text-[#475569]">
            Round {latest.round} <span className="text-[#CBD5E1]">·</span> Error{' '}
            <strong className={latest.loss < 0.12 ? 'text-[#059669]' : 'text-[#DC2626]'}>
              {latest.loss.toFixed(3)}
            </strong>
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full"
        role="img"
        aria-label="Chart of neural network prediction error over training rounds"
      >
        {/* Horizontal gridlines */}
        {[0, 0.25, 0.5, 0.75, 1.0].map((tick) => {
          const y = toY(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke={tick === 0 ? '#94A3B8' : '#E2E8F0'}
                strokeWidth={tick === 0 ? 1.2 : 1}
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fontFamily="IBM Plex Mono, monospace"
                fill="#64748B"
                className="tabular-nums"
              >
                {tick.toFixed(2)}
              </text>
            </g>
          );
        })}

        {/* Goal zone */}
        <rect
          x={padLeft}
          y={toY(0.1)}
          width={plotW}
          height={toY(0) - toY(0.1)}
          fill="#059669"
          opacity="0.08"
        />
        <text
          x={width - padRight - 4}
          y={toY(0.03)}
          textAnchor="end"
          fontSize="9.5"
          fontWeight="600"
          fill="#047857"
        >
          Goal zone (under 0.10)
        </text>

        {/* Area & Line */}
        {areaData && <path d={areaData} fill="#0284C7" opacity="0.1" />}
        {history.length > 0 && (
          <path
            d={pathData}
            fill="none"
            stroke="#0284C7"
            strokeWidth="2.25"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {/* Latest point dot */}
        {latest && (
          <circle
            cx={toX(latest.round)}
            cy={toY(latest.loss)}
            r="4.5"
            fill={latest.loss < 0.12 ? '#059669' : '#DC2626'}
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
        )}

        {/* X-axis label */}
        <text
          x={padLeft + plotW / 2}
          y={height - 6}
          textAnchor="middle"
          fontSize="10"
          fill="#64748B"
        >
          Training Rounds (0 to {maxRound})
        </text>
      </svg>
    </div>
  );
}
