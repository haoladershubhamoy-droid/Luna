import { LearningStage, Scenario, ScenarioExample } from '../types';

interface NetworkCanvasProps {
  scenario: Scenario;
  example: ScenarioExample;
  weights: [number, number, number];
  bias: number;
  contributions: [number, number, number];
  weightedSum: number;
  prediction: number;
  error: number;
  loss: number;
  stage: LearningStage;
  lastDeltas: [number, number, number];
  lastBiasDelta: number;
}

export function NetworkCanvas({
  scenario,
  example,
  weights,
  bias,
  contributions,
  weightedSum,
  prediction,
  error,
  loss,
  stage,
  lastDeltas,
  lastBiasDelta,
}: NetworkCanvasProps) {
  const inputY = [82, 184, 286];
  const sumX = 438;
  const sumY = 184;
  const outX = 618;
  const outY = 184;
  const inputX = 112;
  const knobX = 278;

  const isGuess = stage === 'guess';
  const isCheck = stage === 'check';
  const isTweak = stage === 'tweak';

  const stageColor = isGuess ? '#0284C7' : isCheck ? '#DC2626' : '#059669';
  const stageBadgeLabel = isGuess
    ? 'Step 1 · Forward Guess'
    : isCheck
      ? 'Step 2 · Backward Error'
      : 'Step 3 · Knob Adjustment';

  const predictionPct = Math.round(prediction * 100);
  const predictedLabel = prediction >= 0.5 ? scenario.positiveLabel : scenario.negativeLabel;
  const isCorrectClass =
    (prediction >= 0.5 && example.target === 1) || (prediction < 0.5 && example.target === 0);

  return (
    <div className="w-full overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
      {/* Subtle diagram header bar — plain unboxed text + semantic cue */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] bg-[#F8FAFC]/80 px-5 py-3">
        <div className="flex items-center gap-2 text-xs font-medium text-[#334155]">
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{ backgroundColor: stageColor }}
            aria-hidden="true"
          />
          <span>{stageBadgeLabel}</span>
          <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
          <span className="text-[#64748B]">Example: {example.name}</span>
        </div>
        <div className="flex items-center gap-3 text-xs text-[#64748B] tabular-nums">
          <span>Target: <strong className="font-semibold text-[#0F172A]">{example.targetLabel} ({example.target.toFixed(2)})</strong></span>
        </div>
      </div>

      {/* Responsive SVG Canvas */}
      <div className="px-2 py-4 sm:px-4">
        <svg
          viewBox="0 0 720 368"
          className="h-auto w-full select-none"
          role="img"
          aria-label={`Interactive neural network diagram currently in ${stage} stage predicting ${predictionPct}% ${scenario.positiveLabel}`}
        >
          <defs>
            <marker
              id="arrow-forward"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#0284C7" />
            </marker>
            <marker
              id="arrow-error"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#DC2626" />
            </marker>
            <marker
              id="arrow-tweak"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill="#059669" />
            </marker>
          </defs>

          {/* Column guide labels */}
          <g className="fill-[#64748B]" fontSize="11" fontWeight="500">
            <text x={inputX} y="28" textAnchor="middle">1. Clues (Inputs)</text>
            <text x={knobX} y="28" textAnchor="middle">2. Weight Knobs</text>
            <text x={sumX} y="28" textAnchor="middle">3. Add + Bias</text>
            <text x={outX} y="28" textAnchor="middle">4. Final Guess</text>
          </g>

          {/* Subtle blueprint vertical dashed guides */}
          <g stroke="#E2E8F0" strokeDasharray="3 4" strokeWidth="1">
            <line x1={inputX} y1="38" x2={inputX} y2="338" opacity="0.7" />
            <line x1={knobX} y1="38" x2={knobX} y2="338" opacity="0.7" />
            <line x1={sumX} y1="38" x2={sumX} y2="338" opacity="0.7" />
            <line x1={outX} y1="38" x2={outX} y2="338" opacity="0.7" />
          </g>

          {/* Connection pipes: Input -> Knob -> Sum */}
          {scenario.inputs.map((inp, idx) => {
            const y = inputY[idx];
            const weight = weights[idx];
            const magnitude = Math.abs(weight);
            const thickness = Math.max(1.75, Math.min(7, 1.5 + magnitude * 2.1));
            const isPositive = weight >= 0;

            const baseStroke = isCheck
              ? '#FCA5A5'
              : isTweak
                ? '#6EE7B7'
                : isPositive
                  ? '#93C5FD'
                  : '#FDBA74';

            const pulseStroke = isCheck ? '#DC2626' : isTweak ? '#059669' : '#0284C7';

            return (
              <g key={inp.id}>
                {/* Base structural line: Input -> Knob */}
                <line
                  x1={inputX + 52}
                  y1={y}
                  x2={knobX - 42}
                  y2={y}
                  stroke={baseStroke}
                  strokeWidth={thickness}
                  strokeLinecap="round"
                  opacity={0.75}
                />
                {/* Animated pulse: Input -> Knob */}
                <line
                  x1={isCheck ? knobX - 42 : inputX + 52}
                  y1={y}
                  x2={isCheck ? inputX + 52 : knobX - 42}
                  y2={y}
                  stroke={pulseStroke}
                  strokeWidth={Math.min(3.5, thickness)}
                  strokeLinecap="round"
                  className={isCheck ? 'animate-flow-backward' : 'animate-flow-forward'}
                  opacity={isCheck ? 0.5 : 0.95}
                />

                {/* Base structural line: Knob -> Sum */}
                <path
                  d={`M ${knobX + 42} ${y} C ${knobX + 95} ${y}, ${sumX - 88} ${sumY}, ${sumX - 44} ${sumY}`}
                  fill="none"
                  stroke={baseStroke}
                  strokeWidth={thickness}
                  strokeLinecap="round"
                  opacity={0.75}
                />
                {/* Animated pulse: Knob -> Sum */}
                <path
                  d={`M ${knobX + 42} ${y} C ${knobX + 95} ${y}, ${sumX - 88} ${sumY}, ${sumX - 44} ${sumY}`}
                  fill="none"
                  stroke={pulseStroke}
                  strokeWidth={Math.min(3.5, thickness)}
                  strokeLinecap="round"
                  className={isCheck ? 'animate-flow-backward' : 'animate-flow-forward'}
                />

                {/* Contribution readout label near curve */}
                <text
                  x={knobX + 76}
                  y={idx === 0 ? y - 8 : idx === 2 ? y + 18 : y - 10}
                  fontSize="11"
                  fontFamily="IBM Plex Mono, monospace"
                  fill={isCheck ? '#B91C1C' : isTweak ? '#047857' : '#334155'}
                  textAnchor="middle"
                  className="tabular-nums"
                >
                  {contributions[idx] >= 0 ? `+${contributions[idx].toFixed(2)}` : contributions[idx].toFixed(2)}
                </text>
              </g>
            );
          })}

          {/* Connection: Sum -> Output */}
          <line
            x1={sumX + 44}
            y1={sumY}
            x2={outX - 56}
            y2={outY}
            stroke={isCheck ? '#FCA5A5' : isTweak ? '#6EE7B7' : '#7DD3FC'}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <line
            x1={isCheck ? outX - 56 : sumX + 44}
            y1={sumY}
            x2={isCheck ? sumX + 44 : outX - 56}
            y2={outY}
            stroke={stageColor}
            strokeWidth="2.5"
            strokeLinecap="round"
            className={isCheck ? 'animate-flow-backward' : 'animate-flow-forward'}
            markerEnd={
              isCheck ? 'url(#arrow-error)' : isTweak ? 'url(#arrow-tweak)' : 'url(#arrow-forward)'
            }
          />
          <text
            x={(sumX + outX) / 2 - 4}
            y={sumY - 14}
            textAnchor="middle"
            fontSize="10.5"
            fontWeight="500"
            fill={stageColor}
          >
            {isCheck ? 'error signal' : isTweak ? 'update step' : '0–1 score'}
          </text>

          {/* Input Nodes */}
          {scenario.inputs.map((inp, idx) => {
            const val = example.inputs[idx];
            const y = inputY[idx];
            return (
              <g key={inp.id}>
                <rect
                  x={inputX - 52}
                  y={y - 26}
                  width="104"
                  height="52"
                  rx="10"
                  fill="#F8FAFC"
                  stroke="#CBD5E1"
                  strokeWidth="1.25"
                />
                <text
                  x={inputX}
                  y={y - 5}
                  textAnchor="middle"
                  fontSize="12"
                  fontWeight="600"
                  fill="#0F172A"
                >
                  {inp.shortLabel}
                </text>
                <text
                  x={inputX}
                  y={y + 14}
                  textAnchor="middle"
                  fontSize="12"
                  fontFamily="IBM Plex Mono, monospace"
                  fill="#0284C7"
                  fontWeight="500"
                  className="tabular-nums"
                >
                  {val.toFixed(2)}
                </text>
              </g>
            );
          })}

          {/* Weight Knob Nodes */}
          {weights.map((weight, idx) => {
            const y = inputY[idx];
            const delta = lastDeltas[idx];
            const knobStroke = isTweak ? '#059669' : isCheck ? '#DC2626' : '#0F172A';
            const knobBg = isTweak ? '#ECFDF5' : isCheck ? '#FEF2F2' : '#FFFFFF';
            return (
              <g key={idx}>
                <rect
                  x={knobX - 42}
                  y={y - 25}
                  width="84"
                  height="50"
                  rx="25"
                  fill={knobBg}
                  stroke={knobStroke}
                  strokeWidth={isTweak ? '2' : '1.5'}
                />
                <text
                  x={knobX}
                  y={y - 5}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#64748B"
                  fontWeight="500"
                >
                  Knob {idx + 1}
                </text>
                <text
                  x={knobX}
                  y={y + 13}
                  textAnchor="middle"
                  fontSize="12.5"
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight="600"
                  fill="#0F172A"
                  className="tabular-nums"
                >
                  × {weight >= 0 ? `+${weight.toFixed(2)}` : weight.toFixed(2)}
                </text>
                {isTweak && Math.abs(delta) > 0.001 && (
                  <text
                    x={knobX}
                    y={y + 39}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontFamily="IBM Plex Mono, monospace"
                    fontWeight="600"
                    fill="#047857"
                    className="tabular-nums"
                  >
                    {delta >= 0 ? `↑ +${delta.toFixed(2)}` : `↓ ${delta.toFixed(2)}`}
                  </text>
                )}
              </g>
            );
          })}

          {/* Sum + Bias Hub */}
          <g className={isGuess ? 'animate-pulse-node' : undefined}>
            <circle
              cx={sumX}
              cy={sumY}
              r="42"
              fill={isTweak ? '#ECFDF5' : '#FFFFFF'}
              stroke={isTweak ? '#059669' : isCheck ? '#DC2626' : '#0284C7'}
              strokeWidth="2"
            />
            <text
              x={sumX}
              y={sumY - 12}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="500"
              fill="#64748B"
            >
              Total
            </text>
            <text
              x={sumX}
              y={sumY + 7}
              textAnchor="middle"
              fontSize="15"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight="600"
              fill="#0F172A"
              className="tabular-nums"
            >
              {weightedSum >= 0 ? `+${weightedSum.toFixed(2)}` : weightedSum.toFixed(2)}
            </text>
            <text
              x={sumX}
              y={sumY + 23}
              textAnchor="middle"
              fontSize="9.5"
              fontFamily="IBM Plex Mono, monospace"
              fill="#64748B"
              className="tabular-nums"
            >
              bias {bias >= 0 ? `+${bias.toFixed(2)}` : bias.toFixed(2)}
            </text>
          </g>
          {isTweak && Math.abs(lastBiasDelta) > 0.001 && (
            <text
              x={sumX}
              y={sumY + 60}
              textAnchor="middle"
              fontSize="10.5"
              fontFamily="IBM Plex Mono, monospace"
              fontWeight="600"
              fill="#047857"
              className="tabular-nums"
            >
              bias {lastBiasDelta >= 0 ? `↑ +${lastBiasDelta.toFixed(2)}` : `↓ ${lastBiasDelta.toFixed(2)}`}
            </text>
          )}

          {/* Output Prediction Node */}
          <g className={isCheck ? 'animate-pulse-node' : undefined}>
            <circle
              cx={outX}
              cy={outY}
              r="52"
              fill={
                isCheck
                  ? isCorrectClass
                    ? '#ECFDF5'
                    : '#FEF2F2'
                  : '#F0F9FF'
              }
              stroke={
                isCheck
                  ? isCorrectClass
                    ? '#059669'
                    : '#DC2626'
                  : '#0284C7'
              }
              strokeWidth="2.5"
            />
            <text
              x={outX}
              y={outY - 17}
              textAnchor="middle"
              fontSize="10.5"
              fontWeight="500"
              fill="#475569"
            >
              Guess: {predictedLabel}
            </text>
            <text
              x={outX}
              y={outY + 9}
              textAnchor="middle"
              fontSize="24"
              fontFamily="Bricolage Grotesque, sans-serif"
              fontWeight="700"
              fill="#0F172A"
              className="tabular-nums"
            >
              {predictionPct}%
            </text>
            <text
              x={outX}
              y={outY + 27}
              textAnchor="middle"
              fontSize="10"
              fontFamily="IBM Plex Mono, monospace"
              fill="#64748B"
              className="tabular-nums"
            >
              chance {scenario.positiveLabel}
            </text>
          </g>

          {/* Error Callout directly under Output during Check stage */}
          {isCheck && (
            <g>
              <rect
                x={outX - 64}
                y={outY + 64}
                width="128"
                height="40"
                rx="8"
                fill="#FEF2F2"
                stroke="#FCA5A5"
                strokeWidth="1"
              />
              <text
                x={outX}
                y={outY + 80}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="600"
                fill="#B91C1C"
              >
                {error >= 0 ? 'Too low' : 'Too high'} · off by {Math.abs(error).toFixed(2)}
              </text>
              <text
                x={outX}
                y={outY + 95}
                textAnchor="middle"
                fontSize="10"
                fontFamily="IBM Plex Mono, monospace"
                fill="#7F1D1D"
                className="tabular-nums"
              >
                Error² = {loss.toFixed(3)}
              </text>
            </g>
          )}

          {/* Legend along bottom */}
          <g fontSize="11" fill="#64748B">
            <line x1="60" y1="348" x2="80" y2="348" stroke="#93C5FD" strokeWidth="4" strokeLinecap="round" />
            <text x="88" y="352">Positive knob (pushes up)</text>

            <line x1="252" y1="348" x2="272" y2="348" stroke="#FDBA74" strokeWidth="4" strokeLinecap="round" />
            <text x="280" y="352">Negative knob (pushes down)</text>

            <line x1="472" y1="348" x2="492" y2="348" stroke="#0F172A" strokeWidth="4" strokeLinecap="round" />
            <text x="500" y="352">Thicker line = stronger vote</text>
          </g>
        </svg>
      </div>
    </div>
  );
}
