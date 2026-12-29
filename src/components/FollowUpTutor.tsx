import { useState } from 'react';
import { Send, Code2, Copy, Check, AlertCircle, X } from 'lucide-react';
import { ChatMessage } from '../types';

interface FollowUpTutorProps {
  simContext: string;
}

const STARTER_QUESTIONS = [
  'Why does it need so many practice rounds?',
  'What happens if the tweak size is way too big?',
  'How is this different from memorizing answers?',
];

const PYTHON_SNIPPET = `from google import genai

client = genai.Client()

interaction = client.interactions.create(
    model="gemini-helium",
    input="Explain how a neural network learns, in three short steps a 12 year old would get.",
)
print(interaction.output_text)`;

const TS_SNIPPET = `import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const interaction = await ai.interactions.create({
  model: "gemini-helium",
  input: "Explain how a neural network learns, in three short steps a 12 year old would get.",
  store: false,
});
console.log(interaction.output_text);`;

export function FollowUpTutor({ simContext }: FollowUpTutorProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [codeLang, setCodeLang] = useState<'python' | 'typescript'>('python');
  const [copied, setCopied] = useState(false);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          history: messages.map(({ role, text: t }) => ({ role, text: t })),
          simContext,
        }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload?.error || 'Could not get an answer right now.');
      }
      setMessages([
        ...nextHistory,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: payload.reply,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeLang === 'python' ? PYTHON_SNIPPET : TS_SNIPPET);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted iframes
    }
  };

  return (
    <section id="ask-gemini" className="border-t border-[#E2E8F0] pt-14">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-[#0F172A] sm:text-3xl [text-wrap:balance]">
            Ask a follow-up question
          </h2>
          <p className="mt-2 text-[15px] leading-relaxed text-[#475569]">
            Still curious about something in the diagram? The tutor sees your current weights and error score so answers match what you are trying.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCodeModal(true)}
          className="inline-flex min-h-[40px] w-fit whitespace-nowrap shrink-0 items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F8FAFC]"
        >
          <Code2 className="h-4 w-4 text-[#475569]" aria-hidden="true" />
          View API Code
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        {/* Chat surface */}
        <div className="flex flex-col rounded-xl border border-[#E2E8F0] bg-white">
          <div className="min-h-[210px] max-h-[380px] flex-1 space-y-5 overflow-y-auto p-5">
            {messages.length === 0 ? (
              <div className="flex h-full flex-col justify-center py-6">
                <p className="mb-4 text-sm text-[#64748B]">
                  Start with one of these questions, or ask your own below:
                </p>
                <div className="flex flex-col items-start gap-2.5">
                  {STARTER_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendMessage(q)}
                      className="text-left text-sm font-medium text-[#0284C7] underline decoration-[#BAE6FD] underline-offset-4 transition-colors hover:text-[#0369A1] hover:decoration-[#0284C7]"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={msg.role === 'user' ? 'flex justify-end' : 'flex justify-start'}
                >
                  <div
                    className={
                      msg.role === 'user'
                        ? 'max-w-[85%] rounded-xl bg-[#0F172A] px-4 py-2.5 text-sm leading-relaxed text-white'
                        : 'max-w-[90%] rounded-xl bg-[#F8FAFC] px-4 py-3 text-sm leading-relaxed text-[#0F172A] border border-[#E2E8F0]'
                    }
                  >
                    <p className="mb-1 text-[11px] font-medium opacity-70">
                      {msg.role === 'user' ? 'You' : 'Gemini Tutor'}
                    </p>
                    <p className="whitespace-pre-line">{msg.text}</p>
                  </div>
                </div>
              ))
            )}
            {loading && (
              <div className="flex justify-start">
                <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3 text-sm text-[#64748B]">
                  Thinking…
                </div>
              </div>
            )}
          </div>

          {error && (
            <div className="mx-5 mb-3 flex items-center gap-2 rounded-lg border border-[#FCA5A5] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]">
              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-[#DC2626]" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-[#E2E8F0] p-3"
          >
            <label htmlFor="chat-input" className="sr-only">
              Ask a follow-up question
            </label>
            <input
              id="chat-input"
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask why the error goes down, or how weights work…"
              maxLength={500}
              className="min-h-[42px] flex-1 rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] px-3.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0284C7] focus:outline-none focus:ring-2 focus:ring-[#0284C7]/20"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex min-h-[42px] whitespace-nowrap shrink-0 items-center gap-2 rounded-lg bg-[#0284C7] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0369A1] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Ask
            </button>
          </form>
        </div>

        {/* Quiet Quick Cheat Sheet beside chat */}
        <div className="flex flex-col justify-between gap-6 py-1">
          <div className="space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A]">Quick Glossary</h3>
              <p className="mt-1 text-xs text-[#64748B]">Three real machine learning words translated into plain English.</p>
            </div>
            <dl className="divide-y divide-[#E2E8F0] text-sm">
              <div className="py-3">
                <dt className="font-semibold text-[#0F172A]">Weight (Knob)</dt>
                <dd className="mt-1 text-[#475569]">How loudly a clue votes. Big positive pushes toward Yes; negative pushes toward No.</dd>
              </div>
              <div className="py-3">
                <dt className="font-semibold text-[#0F172A]">Loss (Mistake Score)</dt>
                <dd className="mt-1 text-[#475569]">A single number measuring how far off the guess was from the right answer.</dd>
              </div>
              <div className="py-3">
                <dt className="font-semibold text-[#0F172A]">Learning Rate (Step Size)</dt>
                <dd className="mt-1 text-[#475569]">How much you twist each knob after a mistake. Too tiny is slow; too huge overshoots.</dd>
              </div>
            </dl>
          </div>
          <p className="text-xs leading-relaxed text-[#64748B]">
            Note: This app runs on the free-tier <code className="font-mono text-[#334155]">gemini-helium</code> model via the server-side Interactions API since paid key setup was skipped.
          </p>
        </div>
      </div>

      {/* API Code Modal */}
      {showCodeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/45 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="api-code-title"
          onClick={() => setShowCodeModal(false)}
        >
          <div
            className="w-full max-w-2xl overflow-hidden rounded-xl border border-[#E2E8F0] bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-5 py-4">
              <div>
                <h3 id="api-code-title" className="text-base font-semibold text-[#0F172A]">
                  Interactions API Snippet
                </h3>
                <p className="text-xs text-[#64748B]">Copy-ready code using the gemini-helium model.</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCodeModal(false)}
                aria-label="Close code dialog"
                className="rounded-lg p-2 text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-2.5">
              <div className="flex items-center gap-1 rounded-lg bg-[#E2E8F0]/70 p-0.5">
                <button
                  type="button"
                  onClick={() => setCodeLang('python')}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    codeLang === 'python' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  Python
                </button>
                <button
                  type="button"
                  onClick={() => setCodeLang('typescript')}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                    codeLang === 'typescript' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  TypeScript
                </button>
              </div>

              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 py-1 text-xs font-medium text-[#0F172A] transition-colors hover:bg-[#F1F5F9]"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#059669]" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>

            <pre className="overflow-x-auto bg-[#0F172A] p-5 font-mono text-[13px] leading-relaxed text-[#E2E8F0]">
              <code>{codeLang === 'python' ? PYTHON_SNIPPET : TS_SNIPPET}</code>
            </pre>
          </div>
        </div>
      )}
    </section>
  );
}
