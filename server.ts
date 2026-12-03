import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ChatTurnInput {
  role: 'user' | 'assistant';
  text: string;
}

interface SupportChatBody {
  messages?: ChatTurnInput[];
  customerContext?: {
    firstName?: string;
    activeOrdersSummary?: string;
    availablePromos?: string;
  };
}

function createGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim() ?? '';
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseErrorStatus(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('403') || raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'Please verify your Gemini API key in Settings > Secrets and try again.',
    };
  }
  if (raw.includes('429') || raw.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'AI support is temporarily busy. Please wait a moment or open a support ticket below.',
    };
  }
  return {
    status: 502,
    message: 'Unable to reach AI support right now. You can escalate directly to our Support Staff below.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/support/chat', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      res.status(503).json({
        error:
          'AI support requires a Gemini API key in Settings > Secrets. You can still submit a support ticket directly to our team below.',
      });
      return;
    }

    const body = (req.body ?? {}) as SupportChatBody;
    if (!Array.isArray(body.messages) || body.messages.length === 0 || body.messages.length > 20) {
      res.status(400).json({ error: 'Provide between 1 and 20 chat messages.' });
      return;
    }

    const sanitizedMessages: ChatTurnInput[] = [];
    for (const msg of body.messages) {
      if (
        !msg ||
        (msg.role !== 'user' && msg.role !== 'assistant') ||
        typeof msg.text !== 'string'
      ) {
        res.status(400).json({ error: 'Invalid chat message format.' });
        return;
      }
      const clean = msg.text.trim().slice(0, 1200);
      if (!clean) continue;
      sanitizedMessages.push({ role: msg.role, text: clean });
    }

    if (sanitizedMessages.length === 0) {
      res.status(400).json({ error: 'Message cannot be empty.' });
      return;
    }

    const ctx = body.customerContext ?? {};
    const firstName = typeof ctx.firstName === 'string' ? ctx.firstName.trim().slice(0, 40) : 'Guest';
    const activeOrdersSummary =
      typeof ctx.activeOrdersSummary === 'string'
        ? ctx.activeOrdersSummary.trim().slice(0, 600)
        : 'None';
    const availablePromos =
      typeof ctx.availablePromos === 'string'
        ? ctx.availablePromos.trim().slice(0, 200)
        : 'WELCOME10 (10% off), FOOD15 (15% off), FREEDELIVERY (free delivery)';

    const systemInstruction = [
      'You are GOODFOOD Care AI, a friendly, concise customer support assistant for GOODFOOD (Malaysian food delivery app using RM currency).',
      `Customer first name: ${firstName}.`,
      `Customer current orders: ${activeOrdersSummary}.`,
      `Active promo codes: ${availablePromos}.`,
      'Platform policies:',
      '- Riders capture a photo proof at restaurant pickup and at doorstep drop-off, visible inside Orders > Details.',
      '- Refunds or duplicate charge reviews are escalated to Support Staff (Hafsa) via the Support Ticket form or "Escalate to Human Ticket".',
      '- Never invent order statuses or promise exact minute ETAs not present in the customer orders summary.',
      '- Keep replies practical, warm, and under 90 words.',
    ].join('\n');

    const transcript = sanitizedMessages
      .map((m) => `${m.role === 'user' ? 'Customer' : 'Assistant'}: ${m.text}`)
      .join('\n');

    try {
      const ai = createGeminiClient();
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `${transcript}\nAssistant:`,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const replyText = response.text?.trim();
      if (!replyText) {
        res.status(502).json({ error: 'AI support returned an empty response. Please try again.' });
        return;
      }
      res.json({ reply: replyText });
    } catch (err) {
      const mapped = parseErrorStatus(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`GOODFOOD server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
