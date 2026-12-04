import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SYSTEM_INSTRUCTION =
  'You are an expert radiology documentation assistant helping licensed radiologists draft structured preliminary reports. Examine the provided medical scan carefully. Do NOT invent patient names or dates. Use precise anatomical and radiological terminology. If image quality is poor, blurry, or obscured by glare, explicitly state image quality limitations first. Output strictly in valid JSON format with the following keys: `study_technique`, `image_quality`, `anatomical_observations` (array of bullet points), `detailed_findings`, `impression` (array of key summary points), and `critical_alert` (boolean + short note if urgent findings are suspected).';

const REPORT_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    study_technique: {
      type: Type.STRING,
      description:
        'Imaging modality, projection/plane, and visible acquisition characteristics without inventing patient identifiers or dates.',
    },
    image_quality: {
      type: Type.STRING,
      description:
        'Assessment of exposure, positioning, inspiration/penetration, motion, glare, or diagnostic limitations. Explicitly note any capture glare, blur, or cropping first.',
    },
    anatomical_observations: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        'Systematic bullet-point radiological observations covering key anatomical structures for the visualized region.',
    },
    detailed_findings: {
      type: Type.STRING,
      description:
        'Cohesive hospital-grade narrative paragraph detailing normal landmarks and any suspected focal, osseous, parenchymal, or soft-tissue abnormalities.',
    },
    impression: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        'Concise, numbered-ready clinical summary points synthesizing the primary preliminary conclusion and recommended correlation if applicable.',
    },
    critical_alert: {
      type: Type.OBJECT,
      properties: {
        flagged: {
          type: Type.BOOLEAN,
          description:
            'True only if urgent or life-threatening findings are suspected (e.g., tension pneumothorax, acute hemorrhage, displaced fracture, free subdiaphragmatic air, large mass effect).',
        },
        note: {
          type: Type.STRING,
          description:
            'Short actionable clinical note explaining the suspected urgent finding if flagged is true, or "No acute critical findings identified on preliminary visual review." if false.',
        },
      },
      required: ['flagged', 'note'],
    },
  },
  required: [
    'study_technique',
    'image_quality',
    'anatomical_observations',
    'detailed_findings',
    'impression',
    'critical_alert',
  ],
};

function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function callGeminiWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status)
          : undefined;
      const isRetryable = status === 503 || status === 500 || status === 429;
      if (!isRetryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '20mb' }));

  app.post('/api/analyze-scan', async (req, res) => {
    try {
      const {
        imageBase64,
        mimeType,
        modality,
        bodyPart,
        clinicalIndication,
        adjustments,
      } = req.body ?? {};

      if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
        res.status(400).json({ error: 'A processed medical scan image is required.' });
        return;
      }

      const allowedMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
      const safeMimeType =
        typeof mimeType === 'string' && allowedMimeTypes.has(mimeType)
          ? mimeType
          : 'image/jpeg';

      const cleanBase64 = imageBase64.includes(',')
        ? imageBase64.split(',')[1]
        : imageBase64;

      const ai = createGeminiClient();
      if (!ai) {
        res.status(500).json({
          error:
            'Gemini API key is not configured. Please verify your API key in Settings > Secrets.',
        });
        return;
      }

      const contextLines: string[] = [
        'Analyze this medical scan image and draft a structured preliminary radiology report.',
        `Selected Modality: ${typeof modality === 'string' && modality ? modality : 'Not specified (infer from image)'}`,
        `Selected Anatomical Region: ${typeof bodyPart === 'string' && bodyPart ? bodyPart : 'Not specified (infer from image)'}`,
        `Clinical Indication: ${
          typeof clinicalIndication === 'string' && clinicalIndication.trim()
            ? clinicalIndication.trim().slice(0, 400)
            : 'Not provided'
        }`,
      ];

      if (adjustments && typeof adjustments === 'object') {
        const applied: string[] = [];
        if (adjustments.grayscale) applied.push('Grayscale monochrome');
        if (adjustments.contrastBoost) applied.push('CLAHE local contrast boost');
        if (adjustments.invert) applied.push('Photometric negative inversion');
        contextLines.push(
          `Digital Film Processing Applied: ${applied.length > 0 ? applied.join(', ') : 'Original unprocessed capture'}`
        );
      }

      contextLines.push(
        'If the image does not appear to be a diagnostic medical scan or has severe glare/blur/cropping, clearly document those quality limitations in image_quality and impression without fabricating anatomy.'
      );

      const response = await callGeminiWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: safeMimeType,
                  data: cleanBase64,
                },
              },
              {
                text: contextLines.join('\n'),
              },
            ],
          },
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            responseMimeType: 'application/json',
            responseSchema: REPORT_SCHEMA,
          },
        })
      );

      const rawText = response.text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: 'The AI model returned an empty response. Please retry analysis.',
        });
        return;
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        if (!jsonMatch) {
          res.status(502).json({
            error: 'Received malformed structured report output. Please retry.',
          });
          return;
        }
        parsed = JSON.parse(jsonMatch[0]);
      }

      const rawAlert =
        typeof parsed.critical_alert === 'object' && parsed.critical_alert !== null
          ? (parsed.critical_alert as Record<string, unknown>)
          : {};

      const report = {
        study_technique:
          typeof parsed.study_technique === 'string'
            ? parsed.study_technique
            : 'Technique details unavailable.',
        image_quality:
          typeof parsed.image_quality === 'string'
            ? parsed.image_quality
            : 'Image quality assessment unavailable.',
        anatomical_observations: Array.isArray(parsed.anatomical_observations)
          ? parsed.anatomical_observations
              .map((item) => String(item).trim())
              .filter(Boolean)
          : [],
        detailed_findings:
          typeof parsed.detailed_findings === 'string'
            ? parsed.detailed_findings
            : 'Detailed findings unavailable.',
        impression: Array.isArray(parsed.impression)
          ? parsed.impression.map((item) => String(item).trim()).filter(Boolean)
          : [],
        critical_alert: {
          flagged: Boolean(rawAlert.flagged),
          note:
            typeof rawAlert.note === 'string' && rawAlert.note.trim()
              ? rawAlert.note.trim()
              : rawAlert.flagged
                ? 'Suspected urgent finding requires immediate radiologist correlation.'
                : 'No acute critical findings identified on preliminary visual review.',
        },
      };

      res.json({ report });
    } catch (err: unknown) {
      console.error('Error in /api/analyze-scan:', err);
      const message =
        err instanceof Error ? err.message : 'Unexpected server error during scan analysis.';
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? Number((err as { status?: number }).status)
          : 500;

      if (status === 400 || status === 403) {
        res.status(status).json({
          error:
            'Authentication or request error with Gemini API. Please check your API key in Settings > Secrets.',
        });
        return;
      }

      if (status === 429) {
        res.status(429).json({
          error:
            'API rate limit reached. Please wait a moment and try generating the report again.',
        });
        return;
      }

      res.status(500).json({ error: message });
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
    app.use(express.static(distPath));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`RadDraft AI server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
