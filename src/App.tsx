import { useCallback, useEffect, useMemo, useState } from 'react';
import { Play, Pause, StepForward, RotateCcw } from 'lucide-react';
import {
  SCENARIOS,
  clampBias,
  clampWeight,
  computeGradients,
  computeLoss,
  forwardPass,
} from './data/scenarios';
import { LearningStage } from './types';
import { NetworkCanvas } from './components/NetworkCanvas';
import { LossChart } from './components/LossChart';
import { ThreeStepExplainer } from './components/ThreeStepExplainer';
import { FollowUpTutor } from './components/FollowUpTutor';

interface LossPoint {
  round: number;
  loss: number;
}

function averageDatasetLoss(
  scenarioIdx: number,
  weights: [number, number, number],
  bias: number,
): number {
  const examples = SCENARIOS[scenarioIdx].examples;
  const total = examples.reduce((acc, ex) => {
    const { prediction } = forwardPass(ex.inputs, weights, bias);
    return acc + computeLoss(prediction, ex.target);
  }, 0);
  return total / examples.length;
}

export default function App() {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const scenario = SCENARIOS[scenarioIdx];

  const [exampleIdx, setExampleIdx] = useState(0);
  const [weights, setWeights] = useState<[number, number, number]>(scenario.initialWeights);
  const [bias, setBias] = useState<number>(scenario.initialBias);
  const [learningRate, setLearningRate] = useState<number>(0.65);
  const [stage, setStage] = useState<LearningStage>('guess');
  const [round, setRound] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [lastDeltas, setLastDeltas] = useState<[number, number, number]>([0, 0, 0]);
  const [lastBiasDelta, setLastBiasDelta] = useState<number>(0);
  const [lossHistory, setLossHistory] = useState<LossPoint[]>(() => [
    { round: 0, loss: averageDatasetLoss(0, SCENARIOS[0].initialWeights, SCENARIOS[0].initialBias) },
  ]);

  const currentExample = scenario.examples[exampleIdx % scenario.examples.length];

  const { contributions, weightedSum, prediction } = useMemo(
    () => forwardPass(currentExample.inputs, weights, bias),
    [currentExample.inputs, weights, bias],
  );

  const { error, dWeights, dBias } = useMemo(
    () => computeGradients(currentExample.inputs, prediction, currentExample.target),
    [currentExample.inputs, prediction, currentExample.target],
  );

  const loss = useMemo(
    () => computeLoss(prediction, currentExample.target),
    [prediction, currentExample.target],
  );

  const avgLoss = useMemo(
    () => averageDatasetLoss(scenarioIdx, weights, bias),
    [scenarioIdx, weights, bias],
  );

  const correctCount = useMemo(() => {
    return scenario.examples.filter((ex) => {
      const p = forwardPass(ex.inputs, weights, bias).prediction;
      return (p >= 0.5 && ex.target === 1) || (p < 0.5 && ex.target === 0);
    }).length;
  }, [scenario.examples, weights, bias]);

  const applyWeightUpdate = useCallback(() => {
    const deltas: [number, number, number] = [
      dWeights[0] * learningRate,
      dWeights[1] * learningRate,
      dWeights[2] * learningRate,
    ];
    const bDelta = dBias * learningRate * 0.6;

    const nextWeights: [number, number, number] = [
      clampWeight(weights[0] + deltas[0]),
      clampWeight(weights[1] + deltas[1]),
      clampWeight(weights[2] + deltas[2]),
    ];
    const nextBias = clampBias(bias + bDelta);
    const nextRound = round + 1;
    const nextAvgLoss = averageDatasetLoss(scenarioIdx, nextWeights, nextBias);

    setLastDeltas(deltas);
    setLastBiasDelta(bDelta);
    setWeights(nextWeights);
    setBias(nextBias);
    setRound(nextRound);
    setLossHistory((prev) => [...prev.slice(-29), { round: nextRound, loss: nextAvgLoss }]);
  }, [dWeights, dBias, learningRate, weights, bias, round, scenarioIdx]);

  const advanceStep = useCallback(() => {
    if (stage === 'guess') {
      setStage('check');
    } else if (stage === 'check') {
      applyWeightUpdate();
      setStage('tweak');
    } else {
      setExampleIdx((prev) => (prev + 1) % scenario.examples.length);
      setStage('guess');
    }
  }, [stage, applyWeightUpdate, scenario.examples.length]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      advanceStep();
    }, 1050);
    return () => window.clearInterval(timer);
  }, [isPlaying, advanceStep]);

  const handleSelectScenario = (idx: number) => {
    const next = SCENARIOS[idx];
    setIsPlaying(false);
    setScenarioIdx(idx);
    setExampleIdx(0);
    setWeights([...next.initialWeights]);
    setBias(next.initialBias);
    setStage('guess');
    setRound(0);
    setLastDeltas([0, 0, 0]);
    setLastBiasDelta(0);
    setLossHistory([{ round: 0, loss: averageDatasetLoss(idx, next.initialWeights, next.initialBias) }]);
  };

  const handleReset = () => {
    setIsPlaying(false);
    setExampleIdx(0);
    setWeights([...scenario.initialWeights]);
    setBias(scenario.initialBias);
    setStage('guess');
    setRound(0);
    setLastDeltas([0, 0, 0]);
    setLastBiasDelta(0);
    setLossHistory([
      { round: 0, loss: averageDatasetLoss(scenarioIdx, scenario.initialWeights, scenario.initialBias) },
    ]);
  };

  const handleManualWeightChange = (index: 0 | 1 | 2, value: number) => {
    setIsPlaying(false);
    setWeights((prev) => {
      const next: [number, number, number] = [...prev];
      next[index] = value;
      return next;
    });
  };

  const stageTitle =
    stage === 'guess'
      ? '01. Make a Guess'
      : stage === 'check'
        ? '02. Measure the Mistake'
        : '03. Tweak the Knobs';

  const stageExplanation =
    stage === 'guess'
      ? `The network multiplies each clue for "${currentExample.name}" by its knob, adds the bias (${bias >= 0 ? '+' : ''}${bias.toFixed(2)}), and squishes the total into a ${Math.round(prediction * 100)}% chance of "${scenario.positiveLabel}".`
      : stage === 'check'
        ? `Compare the guess (${prediction.toFixed(2)}) with the real answer (${currentExample.target.toFixed(2)} ${currentExample.targetLabel}). It is ${
            Math.abs(error) < 0.15
              ? 'super close already!'
              : error > 0
                ? `too low by ${Math.abs(error).toFixed(2)}, so the knobs need a nudge upward on helpful clues.`
                : `too high by ${Math.abs(error).toFixed(2)}, so the knobs need a nudge downward.`
          }`
        : `Every knob was twisted slightly based on how big the mistake was and your step size (${learningRate.toFixed(2)}). ${scenario.idealNote}`;

  const simContext = `Scenario: ${scenario.name} (${scenario.question}). Example: ${currentExample.name}. Current stage: ${stage}. Round: ${round}. Weights: [${weights.map((w) => w.toFixed(2)).join(', ')}], bias: ${bias.toFixed(2)}. Prediction: ${Math.round(prediction * 100)}% ${scenario.positiveLabel} vs target ${currentExample.targetLabel}. Average error (MSE): ${avgLoss.toFixed(3)}. Score: ${correctCount}/4 right.`;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-[#E2E8F0] bg-[#F8FAFC]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-5 sm:px-8">
          <a
            href="#top"
            className="whitespace-nowrap shrink-0 font-display text-lg font-bold tracking-tight text-[#0F172A]"
          >
            NeuronLab
          </a>

          <nav className="hidden items-center gap-6 text-sm font-medium text-[#475569] md:flex" aria-label="Primary">
            <a
              href="#simulator"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#0F172A] hover:underline underline-offset-4"
            >
              Simulator
            </a>
            <a
              href="#error-curve"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#0F172A] hover:underline underline-offset-4"
            >
              Error Curve
            </a>
            <a
              href="#three-steps"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#0F172A] hover:underline underline-offset-4"
            >
              Three Steps
            </a>
            <a
              href="#ask-gemini"
              className="whitespace-nowrap shrink-0 transition-colors hover:text-[#0F172A] hover:underline underline-offset-4"
            >
              Ask Gemini
            </a>
          </nav>

          <a
            href="#three-steps"
            className="whitespace-nowrap shrink-0 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1E293B]"
          >
            Explain with AI
          </a>
        </div>
      </header>

      <main id="top" className="mx-auto max-w-[1200px] space-y-14 px-5 pb-20 pt-10 sm:px-8 sm:pt-12">
        {/* Compact Editorial Hero + Workspace Toolbar */}
        <section id="simulator" className="space-y-6">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="mb-2 text-xs font-medium text-[#64748B]">
                Interactive Lesson <span aria-hidden="true">·</span> Guess, Check, and Tweak
              </p>
              <h1 className="text-[clamp(2rem,3.6vw,2.85rem)] font-bold leading-[1.1] tracking-tight text-[#0F172A] [text-wrap:balance]">
                How a neural network learns, in three short steps.
              </h1>
              <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-[#475569]">
                Neural networks learn just like practicing a skill: make a guess, see how far off you were, and twist the knobs to do better next time.
              </p>
            </div>

            {/* Scenario selector (Interactive segmented control in workspace toolbar, not top bar) */}
            <div className="flex flex-col gap-1.5 lg:items-end">
              <span className="text-xs font-medium text-[#64748B]">Pick a mystery to train:</span>
              <div className="flex w-fit items-center gap-1 rounded-lg bg-[#E2E8F0]/75 p-1" role="group" aria-label="Choose scenario">
                {SCENARIOS.map((sc, idx) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => handleSelectScenario(idx)}
                    className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      scenarioIdx === idx
                        ? 'bg-white text-[#0F172A] shadow-sm'
                        : 'text-[#475569] hover:text-[#0F172A]'
                    }`}
                  >
                    {sc.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Two-Zone Sandbox Layout (60-65% Stage / 35-40% Control & Concept Deck) */}
          <div className="grid items-start gap-6 lg:grid-cols-[1.58fr_1fr]">
            {/* Left / Stage Zone */}
            <div className="space-y-4">
              <NetworkCanvas
                scenario={scenario}
                example={currentExample}
                weights={weights}
                bias={bias}
                contributions={contributions}
                weightedSum={weightedSum}
                prediction={prediction}
                error={error}
                loss={loss}
                stage={stage}
                lastDeltas={lastDeltas}
                lastBiasDelta={lastBiasDelta}
              />

              {/* Step & Playback Controls Bar */}
              <div className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                {/* 3-Step Jump Selector */}
                <div className="flex items-center gap-1 rounded-lg bg-[#F1F5F9] p-1" role="group" aria-label="Learning step">
                  {(
                    [
                      { id: 'guess', label: '01. Guess' },
                      { id: 'check', label: '02. Check' },
                      { id: 'tweak', label: '03. Tweak' },
                    ] as Array<{ id: LearningStage; label: string }>
                  ).map((item) => {
                    const active = stage === item.id;
                    const activeColor =
                      item.id === 'guess'
                        ? 'text-[#0284C7]'
                        : item.id === 'check'
                          ? 'text-[#DC2626]'
                          : 'text-[#059669]';
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setIsPlaying(false);
                          if (item.id === 'tweak' && stage !== 'tweak') {
                            applyWeightUpdate();
                          }
                          setStage(item.id);
                        }}
                        className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? `bg-white shadow-sm ${activeColor}`
                            : 'text-[#475569] hover:text-[#0F172A]'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                {/* Playback buttons */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsPlaying((prev) => !prev)}
                    className="inline-flex min-h-[38px] whitespace-nowrap shrink-0 items-center gap-1.5 rounded-lg bg-[#0284C7] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0369A1]"
                  >
                    {isPlaying ? <Pause className="h-3.5 w-3.5" aria-hidden="true" /> : <Play className="h-3.5 w-3.5" aria-hidden="true" />}
                    {isPlaying ? 'Pause' : 'Auto-Train'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlaying(false);
                      advanceStep();
                    }}
                    className="inline-flex min-h-[38px] whitespace-nowrap shrink-0 items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-1.5 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
                  >
                    <StepForward className="h-3.5 w-3.5" aria-hidden="true" />
                    Next Step
                  </button>
                  <button
                    type="button"
                    onClick={handleReset}
                    aria-label="Reset simulation"
                    className="inline-flex min-h-[38px] whitespace-nowrap shrink-0 items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#64748B] transition-colors hover:bg-[#F8FAFC] hover:text-[#0F172A]"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reset
                  </button>
                </div>
              </div>

              {/* Example Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-1">
                <span className="text-xs font-medium text-[#64748B]">Test example:</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {scenario.examples.map((ex, idx) => (
                    <button
                      key={ex.name}
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setExampleIdx(idx);
                        setStage('guess');
                      }}
                      className={`whitespace-nowrap shrink-0 rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        exampleIdx === idx
                          ? 'bg-[#0F172A] text-white'
                          : 'bg-[#E2E8F0]/70 text-[#475569] hover:text-[#0F172A]'
                      }`}
                    >
                      {ex.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right / Control & Concept Deck */}
            <aside className="flex flex-col gap-5">
              {/* Live readout + Step Callout */}
              <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
                <div className="mb-4 grid grid-cols-3 divide-x divide-[#E2E8F0] border-b border-[#E2E8F0] pb-4 text-center">
                  <div className="pr-2">
                    <p className="text-[11px] font-medium text-[#64748B]">Rounds</p>
                    <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-[#0F172A]">
                      {round}
                    </p>
                  </div>
                  <div className="px-2">
                    <p className="text-[11px] font-medium text-[#64748B]">Score</p>
                    <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-[#0F172A]">
                      {correctCount}/4
                    </p>
                  </div>
                  <div className="pl-2">
                    <p className="text-[11px] font-medium text-[#64748B]">Avg Error</p>
                    <p
                      className={`mt-0.5 font-mono text-lg font-semibold tabular-nums ${
                        avgLoss < 0.12 ? 'text-[#059669]' : 'text-[#DC2626]'
                      }`}
                    >
                      {avgLoss.toFixed(2)}
                    </p>
                  </div>
                </div>

                <h2 className="text-base font-semibold text-[#0F172A]">{stageTitle}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#475569]">{stageExplanation}</p>
              </div>

              {/* Manual Weight Knobs */}
              <div className="rounded-xl border border-[#E2E8F0] bg-white p-5">
                <div className="mb-4">
                  <h3 className="text-base font-semibold text-[#0F172A]">Twist the Knobs Yourself</h3>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Drag any knob to watch the guess change instantly.
                  </p>
                </div>

                <div className="space-y-4">
                  {scenario.inputs.map((inp, idx) => (
                    <div key={inp.id} className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor={`weight-slider-${idx}`} className="font-medium text-[#0F172A]">
                          Knob {idx + 1}: {inp.label}
                        </label>
                        <span className="font-mono font-semibold tabular-nums text-[#334155]">
                          {weights[idx] >= 0 ? `+${weights[idx].toFixed(2)}` : weights[idx].toFixed(2)}
                        </span>
                      </div>
                      <input
                        id={`weight-slider-${idx}`}
                        type="range"
                        min={-2.5}
                        max={2.5}
                        step={0.05}
                        value={weights[idx]}
                        onChange={(e) => handleManualWeightChange(idx as 0 | 1 | 2, Number(e.target.value))}
                        className="knob-slider w-full"
                      />
                    </div>
                  ))}

                  <div className="space-y-1.5 border-t border-[#F1F5F9] pt-4">
                    <div className="flex items-center justify-between text-xs">
                      <label htmlFor="learning-rate-slider" className="font-medium text-[#0F172A]">
                        Tweak Speed (Learning Rate)
                      </label>
                      <span className="font-mono font-semibold tabular-nums text-[#0284C7]">
                        {learningRate.toFixed(2)}
                      </span>
                    </div>
                    <input
                      id="learning-rate-slider"
                      type="range"
                      min={0.1}
                      max={1.4}
                      step={0.05}
                      value={learningRate}
                      onChange={(e) => setLearningRate(Number(e.target.value))}
                      className="knob-slider w-full"
                    />
                    <div className="flex justify-between text-[11px] text-[#64748B]">
                      <span>Gentle (0.10)</span>
                      <span>Bold (1.40)</span>
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          </div>

          {/* Error Curve Chart below the split */}
          <LossChart history={lossHistory} />
        </section>

        {/* Live Gemini 3-Step Explainer Section */}
        <ThreeStepExplainer />

        {/* Live Gemini Follow-Up Tutor Chat Section */}
        <FollowUpTutor simContext={simContext} />
      </main>

      <footer className="border-t border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-5 py-6 text-xs text-[#64748B] sm:flex-row sm:items-center sm:px-8">
          <p>NeuronLab · Interactive neural network learning playground</p>
          <div className="flex items-center gap-5">
            <a href="#simulator" className="hover:text-[#0F172A]">Simulator</a>
            <a href="#three-steps" className="hover:text-[#0F172A]">Three Steps</a>
            <a href="#ask-gemini" className="hover:text-[#0F172A]">Ask Gemini</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
