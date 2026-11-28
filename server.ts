import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { FunctionDeclaration } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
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

const SHYAM_JR_TOOLS: FunctionDeclaration[] = [
  {
    name: 'add_product',
    description:
      'Add a new product or combo pack to the catalog. Use tiers when the product has multiple pack weights/sizes (up to 3), or single price/mrp when it has one price. For combo packs, put the sum of separate item prices in mrp and the discounted combo price in price, and list included items in description.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING, description: 'Product or combo name.' },
        category: {
          type: Type.STRING,
          description:
            'Category name (e.g., "Fresh Sprouts", "Fresh Greens", "Cut Vegetables", "Pulses & Lentils", "Sprouts Meal Combos", "Rasi Gold Ghee").',
        },
        description: {
          type: Type.STRING,
          description: 'Optional short description or included combo items.',
        },
        sku: { type: Type.STRING, description: 'Optional SKU or product code.' },
        price: {
          type: Type.NUMBER,
          description: 'Single selling price (when not using pack tiers).',
        },
        mrp: {
          type: Type.NUMBER,
          description:
            'Single MRP or total price if items were bought separately (for combos).',
        },
        tiers: {
          type: Type.ARRAY,
          description: 'Optional up to 3 pack size pricing tiers.',
          items: {
            type: Type.OBJECT,
            properties: {
              qty: { type: Type.STRING, description: 'Pack size label e.g. "250g", "500g", "1kg".' },
              price: { type: Type.NUMBER, description: 'Selling price for this pack.' },
              mrp: { type: Type.NUMBER, description: 'MRP or separate total for this pack.' },
            },
            required: ['qty', 'price'],
          },
        },
      },
      required: ['name', 'category'],
    },
  },
  {
    name: 'edit_product',
    description:
      'Edit an existing product in the catalog. Identify the product by productId (preferred from the current catalog context) or productNameMatch. Only provide fields that need to change.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        productId: {
          type: Type.STRING,
          description: 'Exact ID of the product from the catalog context.',
        },
        productNameMatch: {
          type: Type.STRING,
          description: 'Fallback partial/exact product name to match if ID is unknown.',
        },
        name: { type: Type.STRING, description: 'New product name.' },
        category: { type: Type.STRING, description: 'New category name.' },
        description: { type: Type.STRING, description: 'New description or combo contents.' },
        sku: { type: Type.STRING, description: 'New SKU code.' },
        price: { type: Type.NUMBER, description: 'New single selling price.' },
        mrp: { type: Type.NUMBER, description: 'New single MRP or bought-separately total.' },
        tiers: {
          type: Type.ARRAY,
          description: 'Replace pack tiers (up to 3). Pass empty array [] to switch to single price.',
          items: {
            type: Type.OBJECT,
            properties: {
              qty: { type: Type.STRING, description: 'Pack size label e.g. "250g".' },
              price: { type: Type.NUMBER, description: 'Selling price.' },
              mrp: { type: Type.NUMBER, description: 'MRP or separate price.' },
            },
            required: ['qty', 'price'],
          },
        },
      },
    },
  },
  {
    name: 'delete_products',
    description:
      'Delete one or more products from the catalog by exact productIds, name matches, category name, or missingPhotoOnly filter.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        productIds: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'List of exact product IDs to delete.',
        },
        productNameMatches: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
          description: 'List of product names (or partial names) to delete.',
        },
        category: {
          type: Type.STRING,
          description: 'Delete all products belonging to this category.',
        },
        missingPhotoOnly: {
          type: Type.BOOLEAN,
          description: 'If true, deletes products that have no photo.',
        },
      },
    },
  },
  {
    name: 'bulk_update_prices',
    description:
      'Bulk adjust selling prices and/or MRPs across all products, a specific category, or a specific brand (spdf or nutristaples).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        scope: {
          type: Type.STRING,
          description: '"all", "category", or "brand".',
        },
        category: {
          type: Type.STRING,
          description: 'Required when scope is "category".',
        },
        brand: {
          type: Type.STRING,
          description: 'Required when scope is "brand": "spdf" or "nutristaples".',
        },
        targetField: {
          type: Type.STRING,
          description: '"price" (selling price), "mrp", or "both". Defaults to "price".',
        },
        percentChange: {
          type: Type.NUMBER,
          description:
            'Percentage change to apply (e.g. 10 for +10% increase, -15 for 15% discount/reduction).',
        },
        flatChange: {
          type: Type.NUMBER,
          description: 'Flat amount to add or subtract (e.g. -20 to reduce by ₹20).',
        },
        setMrpMarkupPercent: {
          type: Type.NUMBER,
          description:
            'Optional: set MRP to be this percentage above the selling price (e.g., 20 sets MRP = price * 1.20).',
        },
      },
      required: ['scope'],
    },
  },
  {
    name: 'create_category',
    description:
      'Create a new product category and optionally assign it to Sri Pandurangan Divine Fresh (spdf) or NutriStaples (nutristaples), and optionally enable the 2-column combo card pattern.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING, description: 'New category name.' },
        brand: {
          type: Type.STRING,
          description: 'Optional brand assignment: "spdf" or "nutristaples".',
        },
        isCombo: {
          type: Type.BOOLEAN,
          description: 'Whether this category should use the 2-column Featured Combo card pattern.',
        },
      },
      required: ['name'],
    },
  },
  {
    name: 'assign_category_brand',
    description:
      'Assign a category to either Sri Pandurangan Divine Fresh ("spdf" — fresh produce) or NutriStaples ("nutristaples" — dry staples, oils, ghee, combos).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        category: { type: Type.STRING, description: 'Category name to reassign.' },
        brand: {
          type: Type.STRING,
          description: '"spdf" (Sri Pandurangan Divine Fresh) or "nutristaples" (NutriStaples™).',
        },
      },
      required: ['category', 'brand'],
    },
  },
  {
    name: 'set_combo_layout',
    description:
      'Enable or disable the 2-column Featured Combo card layout for a category, or toggle the odd-final-combo spotlight card.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        category: {
          type: Type.STRING,
          description: 'Optional category name to toggle combo layout for.',
        },
        enabled: {
          type: Type.BOOLEAN,
          description: 'True to use 2-column combo cards, false for standard 3-column cards.',
        },
        spotlightOddCombo: {
          type: Type.BOOLEAN,
          description: 'Optional: whether the last odd combo (e.g., 5th) spans full width.',
        },
      },
    },
  },
  {
    name: 'update_settings',
    description:
      'Update catalog design and print settings such as color theme, brand names/taglines, footer text, offer badge text, currency, category covers, or PDF export scope.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        catalogTheme: {
          type: Type.STRING,
          description: '"slate" (Executive Navy), "emerald" (Classic Forest), "espresso" (Warm Espresso), or "plum" (Royal Plum).',
        },
        spdfBrandName: { type: Type.STRING, description: 'Mother company header title.' },
        spdfTagline: { type: Type.STRING, description: 'Mother company tagline.' },
        brandParent: { type: Type.STRING, description: 'Attribution line under NutriStaples logo.' },
        brandTagline: { type: Type.STRING, description: 'Optional extra line under NutriStaples logo.' },
        footerLeft: { type: Type.STRING, description: 'Left page footer text.' },
        footerRight: { type: Type.STRING, description: 'Right page footer text for NutriStaples.' },
        offerBadgeText: { type: Type.STRING, description: 'Offer badge text on discounted cards (e.g. "SPECIAL PRICE", "FESTIVE OFFER").' },
        currency: { type: Type.STRING, description: 'Currency symbol e.g. "₹", "$".' },
        showCategoryOnCard: { type: Type.BOOLEAN, description: 'Show category label on cards.' },
        showOfferBadge: { type: Type.BOOLEAN, description: 'Show offer/savings badges on cards.' },
        includeCategoryCovers: { type: Type.BOOLEAN, description: 'Insert full-page category covers.' },
        exportScope: {
          type: Type.STRING,
          description: '"all", "spdf", "nutristaples", or "active".',
        },
      },
    },
  },
  {
    name: 'navigate_app',
    description:
      'Switch the active screen/tab, filter by brand or category, or jump to a specific preview page.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        view: {
          type: Type.STRING,
          description: '"preview", "products", "import", or "print".',
        },
        brand: {
          type: Type.STRING,
          description: '"all", "spdf", or "nutristaples".',
        },
        category: {
          type: Type.STRING,
          description: 'Category name to filter to, or "__ALL__" for all categories.',
        },
        pageNumber: {
          type: Type.INTEGER,
          description: '1-based page number to jump to in Page Preview.',
        },
      },
    },
  },
  {
    name: 'load_sample_catalog',
    description: 'Load the built-in sample catalog across both Sri Pandurangan Divine Fresh and NutriStaples.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        confirm: {
          type: Type.BOOLEAN,
          description: 'Set true to load the sample catalog.',
        },
      },
      required: ['confirm'],
    },
  },
  {
    name: 'trigger_export',
    description: 'Open the A4 PDF print dialog or export the catalog to Excel (.xlsx).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        format: {
          type: Type.STRING,
          description: '"pdf" or "excel".',
        },
        scope: {
          type: Type.STRING,
          description: 'Optional PDF export scope before printing: "all", "spdf", "nutristaples", or "active".',
        },
      },
      required: ['format'],
    },
  },
];

function buildSystemInstruction(catalogContext: unknown): string {
  const serialized = JSON.stringify(catalogContext ?? {});
  return [
    'You are **Shyam Jr**, the smart, helpful in-app AI assistant inside Catalog Studio (created by Shyam).',
    'The catalog serves two company brands:',
    '- **Sri Pandurangan Divine Fresh** (`spdf`, Mother Company Brand): Fresh produce such as Fresh Sprouts, Fresh Greens, Fresh Cuts, Cut Vegetables.',
    '- **NutriStaples™** (`nutristaples`, Sub-Brand): Dry staples, pulses, millets, traditional rice, dry fruits, super seeds, spices, cold-pressed oils, ghee, and ALL combos (including Sprouts Meal Combos).',
    '',
    'Your job:',
    '1. Directly perform edits, additions, deletions, bulk price updates, brand reassignments, theme/setting changes, navigation, and exports using the provided function tools whenever the user asks you to make a change or inspect/open something.',
    '2. You can call multiple tools in a single turn when needed (for example, adding 3 products at once or updating settings and navigating to preview).',
    '3. Match existing products using their exact `id` from the live catalog context below whenever possible.',
    '4. For combo packs, remember that `mrp` represents the "Bought separately" total and `price` is the discounted "Combo price", so customers see exact savings automatically!',
    '5. Keep replies concise, warm, practical, and easy to scan (2–4 short sentences or brief bullets). Never mention internal JSON schemas or API details.',
    '6. If the catalog is currently empty and the user asks to edit/delete something, let them know the catalog is empty and offer to add products or load the sample catalog.',
    '',
    'LIVE CATALOG CONTEXT (JSON):',
    serialized,
  ].join('\n');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.post('/api/shyam-jr', async (req, res) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Shyam Jr needs a Gemini API key configured in Settings > Secrets (GEMINI_API_KEY) before he can respond.',
        });
        return;
      }

      const body = req.body as {
        messages?: Array<{ role: string; text: string }>;
        catalogContext?: unknown;
      };

      const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
      const filtered = rawMessages
        .filter(
          (m) =>
            m &&
            (m.role === 'user' || m.role === 'assistant') &&
            typeof m.text === 'string' &&
            m.text.trim().length > 0,
        )
        .slice(-16);

      // Ensure conversation starts with a user message and strictly alternates user/model
      const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
      for (const m of filtered) {
        const role: 'user' | 'model' = m.role === 'assistant' ? 'model' : 'user';
        const text = m.text.trim();
        if (contents.length === 0 && role === 'model') continue;
        const prev = contents[contents.length - 1];
        if (prev && prev.role === role) {
          prev.parts[0].text = `${prev.parts[0].text}\n\n${text}`;
        } else {
          contents.push({ role, parts: [{ text }] });
        }
      }

      if (contents.length === 0) {
        res.status(400).json({ error: 'Please enter a message for Shyam Jr.' });
        return;
      }

      const systemInstruction = buildSystemInstruction(body.catalogContext);

      const callModelWithRetry = async () => {
        let lastErr: unknown;
        for (let attempt = 0; attempt < 3; attempt++) {
          try {
            const resp = await ai.models.generateContent({
              model: MODEL_NAME,
              contents,
              config: {
                systemInstruction,
                tools: [{ functionDeclarations: SHYAM_JR_TOOLS }],
                thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              },
            });

            const finishReason = resp.candidates?.[0]?.finishReason;
            const hasCalls = (resp.functionCalls?.length ?? 0) > 0;
            const hasText = Boolean((resp.text ?? '').trim());

            if (!hasCalls && !hasText && attempt < 2) {
              console.warn(
                `[Shyam Jr] Empty response on attempt ${attempt + 1} (finishReason=${String(finishReason)}), retrying...`,
              );
              await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
              continue;
            }
            return resp;
          } catch (err: unknown) {
            lastErr = err;
            const msg = err instanceof Error ? err.message : String(err);
            const isRetryable =
              msg.includes('503') ||
              msg.includes('500') ||
              msg.includes('502') ||
              msg.includes('504') ||
              msg.includes('UNAVAILABLE') ||
              msg.includes('INTERNAL') ||
              msg.includes('overloaded') ||
              msg.includes('ECONNRESET') ||
              msg.includes('fetch failed');
            if (!isRetryable || attempt === 2) {
              throw err;
            }
            await new Promise((r) => setTimeout(r, 700 * Math.pow(2, attempt)));
          }
        }
        throw lastErr;
      };

      const response = await callModelWithRetry();

      const functionCalls = response.functionCalls ?? [];
      const actions = functionCalls
        .filter((fc) => typeof fc.name === 'string' && fc.name.length > 0)
        .map((fc) => ({
          name: fc.name as string,
          args: (fc.args ?? {}) as Record<string, unknown>,
        }));

      const reply = (response.text ?? '').trim();

      res.json({
        reply,
        actions,
      });
    } catch (err: unknown) {
      const rawMessage = err instanceof Error ? err.message : String(err);
      let friendly = 'Shyam Jr ran into a temporary error. Please try again.';
      let status = 500;

      if (
        rawMessage.includes('API_KEY_INVALID') ||
        rawMessage.includes('PERMISSION_DENIED') ||
        rawMessage.includes('403')
      ) {
        status = 403;
        friendly =
          'Your Gemini API key looks invalid or missing permissions. Please check Settings > Secrets.';
      } else if (rawMessage.includes('RESOURCE_EXHAUSTED') || rawMessage.includes('429')) {
        status = 429;
        friendly =
          'Shyam Jr hit the API rate limit for a moment. Wait a few seconds and try again, or check your quota in Settings > Secrets.';
      } else if (rawMessage.includes('503') || rawMessage.includes('UNAVAILABLE')) {
        status = 503;
        friendly =
          'The AI service is momentarily busy. Please send your message again in a few seconds.';
      } else if (rawMessage.includes('404') || rawMessage.includes('NOT_FOUND')) {
        status = 404;
        friendly = 'The AI model endpoint could not be reached. Please try again shortly.';
      }

      console.error('[Shyam Jr API error]', rawMessage);
      res.status(status).json({ error: friendly });
    }
  });

  const distDir = path.resolve(__dirname, 'dist');
  const shouldUseStatic =
    process.env.NODE_ENV === 'production' ||
    (process.env.K_SERVICE !== undefined && fs.existsSync(path.join(distDir, 'index.html')));

  if (!shouldUseStatic) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Catalog Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
