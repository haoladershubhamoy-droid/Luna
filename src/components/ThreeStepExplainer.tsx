import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, AlertCircle, ArrowRight } from 'lucide-react';
import { ExplanationResponse } from '../types';

const ANALOGIES = ['Video Games', 'Cooking', 'Basketball', 'Drawing'];
const LEVELS = ['10-year-old', '12-year-old', 'High School'];

const TOPIC_PRESETS = [
  'how a neural network learns',
  'how image recognition spots a cat',
  'how a music app picks your next song',
  'how a self-driving car reads stop signs',
];

const STEP_ACCENTS = [
  { label: 'Step 01', color: '#0284C7' },
  { label: 'Step 02', color: '#DC2626' },
  { label: 'Step 03', color: '#059669' },
];

export function ThreeStepExplainer() {
  const [topic, setTopic] = useState('how a neural network learns');
  const [analogy, setAnalogy] = useState('Video Games');
  const [level, setLevel] = useState('12-year-old');
  const [data, setData] = useState<ExplanationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const hasLoadedInitial = useRef(false);

  const fetchExplanation = useCallback(
    async (nextTopic: string, nextAnalogy: string, nextLevel: string) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch('/api/explain', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topic: nextTopic.trim() || 'how a neural network learns',
            analogy: nextAnalogy,
            level: nextLevel,
          }),
        });
        const payload = await res.json();
        if (!res.ok) {
          throw new Error(payload?.error || 'Could not generate explanation.');
        }
        setData(payload as ExplanationResponse);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Something went wrong.');
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (hasLoadedInitial.current) return;
    hasLoadedInitial.current = true;
    void fetchExplanation('how a neural network learns', 'Video Games', '12-year-old');
  }, [fetchExplanation]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void fetchExplanation(topic, analogy, level);
  };

  return (
    <section id="three-steps" className="border-t border-[#E2E8F0] pt-14">
      <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-2xl">
          <p className="mb-1.5 text-xs font-medium text-[#64748B]">
            Live AI Explanation <span aria-hidden="true">·</span> Powered by Gemini Helium
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl [text-wrap:balance]">
            Three short steps, explained your way
          </h2>
          <p className="mt-2 text-[15px] leading-relaxed text-[#475569]">
            Pick an analogy or type any machine learning question. Gemini rewrites the exact three-step learning loop using examples you already know.
          </p>
        </div>

        {/* Reading level segmented control */}
        <div className="flex w-fit items-center gap-1 rounded-lg bg-[#E2E8F0]/70 p-1" role="group" aria-label="Reading level">
          {LEVELS.map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => {
                setLevel(lvl);
                void fetchExplanation(topic, analogy, lvl);
              }}
              className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                level === lvl
                  ? 'bg-white text-[#0F172A] shadow-sm'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Prompt & Analogy Controls */}
      <form
        onSubmit={handleSubmit}
        className="mb-8 flex flex-col gap-4 rounded-xl border border-[#E2E8F0] bg-white p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <label htmlFor="explain-topic-input" className="sr-only">
            Topic to explain in three short steps
          </label>
          <input
            id="explain-topic-input"
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="e.g. how a neural network learns"
            maxLength={140}
            className="min-h-[42px] flex-1 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0284C7] focus:outline-none focus:ring-2 focus:ring-[#0284C7]/20"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-[42px] whitespace-nowrap shrink-0 items-center justify-center gap-2 rounded-lg bg-[#0F172A] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1E293B] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" />
                Writing…
              </>
            ) : (
              <>
                Explain Again
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </>
            )}
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#F1F5F9] pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#64748B]">Analogy:</span>
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-[#F1F5F9] p-1">
              {ANALOGIES.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setAnalogy(item);
                    void fetchExplanation(topic, item, level);
                  }}
                  className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    analogy === item
                      ? 'bg-white text-[#0F172A] shadow-sm'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#64748B]">
            <span>Try:</span>
            {TOPIC_PRESETS.slice(1).map((preset, idx) => (
              <span key={preset} className="inline-flex items-center gap-3">
                {idx > 0 && <span className="text-[#CBD5E1]" aria-hidden="true">·</span>}
                <button
                  type="button"
                  onClick={() => {
                    setTopic(preset);
                    void fetchExplanation(preset, analogy, level);
                  }}
                  className="text-left underline decoration-[#CBD5E1] underline-offset-4 transition-colors hover:text-[#0284C7] hover:decoration-[#0284C7]"
                >
                  {preset.replace('how ', '')}
                </button>
              </span>
            ))}
          </div>
        </div>
      </form>

      {/* Error Banner */}
      {error && (
        <div
          role="alert"
          className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-5 py-4 text-sm text-[#991B1B]"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
            <p>{error}</p>
          </div>
          <button
            type="button"
            onClick={() => void fetchExplanation(topic, analogy, level)}
            className="whitespace-nowrap shrink-0 rounded-lg border border-[#FCA5A5] bg-white px-3.5 py-1.5 text-xs font-medium text-[#991B1B] transition-colors hover:bg-[#FEE2E2]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Three Steps Content Strip (Single Elevation, Hairline Dividers) */}
      {loading && !data && (
        <div className="grid gap-8 md:grid-cols-3" aria-busy="true" aria-label="Loading three-step explanation">
          {[0, 1, 2].map((i) => (
            <div key={i} className="border-t border-[#CBD5E1] pt-5 animate-pulse">
              <div className="mb-3 h-3 w-20 rounded bg-[#E2E8F0]" />
              <div className="mb-3 h-6 w-3/4 rounded bg-[#E2E8F0]" />
              <div className="mb-2 h-4 w-full rounded bg-[#F1F5F9]" />
              <div className="h-4 w-5/6 rounded bg-[#F1F5F9]" />
            </div>
          ))}
        </div>
      )}

      {data && (
        <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-xl font-semibold text-[#0F172A]">{data.headline}</h3>
            <p className="text-xs text-[#64748B]">
              {data.analogy} analogy <span aria-hidden="true">·</span> For a {data.level}
            </p>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            {data.steps.slice(0, 3).map((step, index) => {
              const accent = STEP_ACCENTS[index] ?? STEP_ACCENTS[0];
              return (
                <article
                  key={`${step.title}-${index}`}
                  className="flex flex-col border-t pt-5"
                  style={{ borderTopColor: accent.color }}
                >
                  <div className="mb-2 flex items-center gap-2 text-xs font-medium text-[#64748B]">
                    <span className="font-mono tabular-nums" style={{ color: accent.color }}>
                      {accent.label}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{step.keyIdea}</span>
                  </div>
                  <h4 className="mb-2.5 text-lg font-semibold text-[#0F172A]">{step.title}</h4>
                  <p className="mb-4 text-[15px] leading-relaxed text-[#334155]">{step.summary}</p>
                  <p className="mt-auto text-sm leading-relaxed text-[#64748B]">
                    <span className="font-medium text-[#0F172A]">Like {data.analogy.toLowerCase()}:</span>{' '}
                    {step.analogyLine}
                  </p>
                </article>
              );
            })}
          </div>

          <div className="mt-8 border-t border-[#E2E8F0] pt-5">
            <p className="max-w-3xl text-base leading-relaxed text-[#0F172A]">
              <span className="font-semibold text-[#0284C7]">The big idea:</span> {data.oneLiner}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
