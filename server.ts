import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MODEL_ID = 'gemini-helium';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const statusMatch =
    (err as { status?: number })?.status ??
    (raw.includes('403') ? 403 : raw.includes('429') ? 429 : raw.includes('404') ? 404 : raw.includes('400') ? 400 : 500);

  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 503,
      message: 'API key is not configured. Please check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (statusMatch === 403 || raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      message: 'The Gemini API key appears invalid or lacks permission. Please verify it in Settings > Secrets.',
    };
  }
  if (statusMatch === 429 || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Rate limit or quota reached. Please wait a moment and try again, or check Settings > Secrets.',
    };
  }
  return {
    status: statusMatch >= 400 && statusMatch < 600 ? statusMatch : 500,
    message: raw || 'Something went wrong while contacting Gemini.',
  };
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/explain', async (req, res) => {
    try {
      const topic = typeof req.body?.topic === 'string' && req.body.topic.trim()
        ? req.body.topic.trim().slice(0, 140)
        : 'how a neural network learns';
      const analogy = typeof req.body?.analogy === 'string' && req.body.analogy.trim()
        ? req.body.analogy.trim().slice(0, 60)
        : 'Video Games';
      const level = typeof req.body?.level === 'string' && req.body.level.trim()
        ? req.body.level.trim().slice(0, 40)
        : '12-year-old';

      const prompt = `Explain ${topic} in three short steps that a ${level} would immediately get. Use a ${analogy} analogy woven cleanly through all three steps. Keep each step crisp, friendly, and concrete—no jargon without plain words.`;

      const interaction = await ai.interactions.create({
        model: MODEL_ID,
        input: prompt,
        system_instruction:
          'You are an extraordinarily clear science educator. Always respond with valid JSON matching the provided schema. Keep each step short (2 concise sentences max), upbeat, and deeply accurate without sounding childish or robotic.',
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              headline: {
                type: 'string',
                description: 'A short, punchy 5-to-8-word summary headline.',
              },
              steps: {
                type: 'array',
                minItems: 3,
                maxItems: 3,
                items: {
                  type: 'object',
                  properties: {
                    title: {
                      type: 'string',
                      description: 'Short 2-to-4-word action title for this step.',
                    },
                    summary: {
                      type: 'string',
                      description: 'One or two short plain-English sentences explaining what happens.',
                    },
                    analogyLine: {
                      type: 'string',
                      description: 'One short concrete comparison line using the chosen analogy.',
                    },
                    keyIdea: {
                      type: 'string',
                      description: 'A 2-to-3-word takeaway concept (e.g., Forward Pass, Error Check, Weight Update).',
                    },
                  },
                  required: ['title', 'summary', 'analogyLine', 'keyIdea'],
                },
              },
              oneLiner: {
                type: 'string',
                description: 'One memorable wrap-up sentence tying all three steps together.',
              },
            },
            required: ['headline', 'steps', 'oneLiner'],
          },
        },
      });

      const rawText = interaction.output_text?.trim() ?? '';
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty explanation. Please try again.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({
        model: MODEL_ID,
        topic,
        analogy,
        level,
        ...parsed,
      });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/chat', async (req, res) => {
    try {
      const message = typeof req.body?.message === 'string' ? req.body.message.trim().slice(0, 500) : '';
      if (!message) {
        res.status(400).json({ error: 'Please type a question first.' });
        return;
      }

      const history: Array<{ role: 'user' | 'assistant'; text: string }> = Array.isArray(req.body?.history)
        ? req.body.history
            .filter(
              (item: unknown): item is { role: 'user' | 'assistant'; text: string } =>
                typeof item === 'object' &&
                item !== null &&
                ((item as { role?: string }).role === 'user' || (item as { role?: string }).role === 'assistant') &&
                typeof (item as { text?: string }).text === 'string' &&
                (item as { text: string }).text.trim().length > 0,
            )
            .slice(-8)
        : [];

      const simContext = typeof req.body?.simContext === 'string' ? req.body.simContext.slice(0, 300) : '';

      const inputSteps = [
        ...history.map((turn) =>
          turn.role === 'user'
            ? { type: 'user_input' as const, content: [{ type: 'text' as const, text: turn.text }] }
            : { type: 'model_output' as const, content: [{ type: 'text' as const, text: turn.text }] },
        ),
        { type: 'user_input' as const, content: [{ type: 'text' as const, text: message }] },
      ];

      const systemInstruction = [
        'You are a friendly, clear tutor inside NeuronLab helping a curious 12-year-old understand how neural networks learn in three steps: (1) Guess, (2) Check the Error, and (3) Tweak the Knobs.',
        'Answer in 2 to 4 short, clear sentences using plain everyday words and concrete examples. Avoid walls of text and avoid markdown headings.',
        simContext ? `Current live sandbox state: ${simContext}` : '',
      ]
        .filter(Boolean)
        .join(' ');

      const interaction = await ai.interactions.create({
        model: MODEL_ID,
        input: inputSteps,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const reply = interaction.output_text?.trim();
      if (!reply) {
        res.status(502).json({ error: 'Gemini returned an empty answer. Please try again.' });
        return;
      }

      res.json({ model: MODEL_ID, reply });
    } catch (err) {
      const { status, message } = formatGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname);
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`NeuronLab server listening on http://localhost:${port}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
