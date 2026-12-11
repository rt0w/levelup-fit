// AI meal understanding with Claude. Returns the same ParsedMeal shape as the local parser.
import Anthropic from '@anthropic-ai/sdk'
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod'
import { z } from 'zod'
import { findFoodByName } from './foods'
import type { ParsedMeal } from './localParser'
import type { MealItem } from './types'
import { uid } from './uid'

export { DEFAULT_MODEL } from './config'
import { DEFAULT_MODEL } from './config'

const ItemSchema = z.object({
  name: z.string().describe('Short Arabic food name, e.g. "رز أبيض مطبوخ"'),
  qty: z.number().nullable().describe('Amount the user stated, in `unit`. null if the user did not state any amount or size.'),
  unit: z.string().describe('One of: g, ml, حبة, صحن, كوب, ملعقة, علبة, شريحة, قطعة, فنجان, سكوب'),
  grams_per_unit: z.number().describe('Grams (or ml) in one `unit`. 1 for g and ml.'),
  per100: z.object({ kcal: z.number(), protein: z.number(), carbs: z.number(), fat: z.number() }).describe('Nutrition per 100 g/ml as eaten (cooked).'),
  confidence: z.enum(['high', 'medium', 'low']).describe('high = amount stated clearly; medium = amount estimated from a size word or a typical portion unit; low = unsure what the food is'),
  note: z.string().nullable().describe('Short Arabic note for the user, e.g. assumption made. null if none.'),
  portion_options: z.array(z.object({ label: z.string(), qty: z.number(), unit: z.string() })).describe('Exactly 3 options: small/medium/large typical portions with Arabic labels like "صغير 180ml"'),
})

const MealSchema = z.object({
  meal_type: z.enum(['breakfast', 'lunch', 'dinner', 'snack']),
  items: z.array(ItemSchema),
  unknown: z.array(z.string()).describe('Words that sound like food but you could not identify'),
})

const SYSTEM = `You turn a spoken or typed meal description into structured nutrition data for a calorie-tracking app.
The user is Omani and usually speaks Gulf/Omani Arabic, sometimes mixed with English. Speech-to-text may misspell words; infer the intended food.
Know Omani and Gulf dishes (عرسية، هريس، شوا، مكبوس/مجبوس، مشاكيك، خبز رخال، قهوة عمانية، حلوى عمانية، كرك، لبن) as well as common gym foods.
Rules:
- One item per distinct food or drink. Ignore verbs and filler words.
- qty: only what the user actually said. If they gave no amount and no size word, set qty to null — the app will ask them. Never invent an amount.
- A size word alone ("صحن كبير", "شوية") counts as an amount: convert it to a typical portion and use confidence "medium".
- per100 must be realistic values for the food as eaten. grams_per_unit must be realistic for that unit and food.
- Water and black coffee/tea without sugar can be included with near-zero calories.
- If the input is a photo, estimate each visible food's amount from the plate and use confidence "medium" (or "low" when hidden or unclear).`

export class AIError extends Error { name = 'AIError' }

export async function parseMealAI(opts: { apiKey: string; model?: string; text?: string; image?: { base64: string; mediaType: 'image/jpeg' | 'image/png' | 'image/webp' } }): Promise<ParsedMeal> {
  const client = new Anthropic({ apiKey: opts.apiKey, dangerouslyAllowBrowser: true, maxRetries: 2 })
  const content: Anthropic.ContentBlockParam[] = []
  if (opts.image) content.push({ type: 'image', source: { type: 'base64', media_type: opts.image.mediaType, data: opts.image.base64 } })
  content.push({ type: 'text', text: opts.text?.trim() ? `Meal description: ${opts.text}` : 'Identify the foods in this photo.' })

  try {
    const res = await client.messages.parse({
      model: opts.model || DEFAULT_MODEL,
      max_tokens: 4000,
      system: SYSTEM,
      messages: [{ role: 'user', content }],
      output_config: { effort: 'low', format: zodOutputFormat(MealSchema) },
    })
    if (res.stop_reason === 'refusal') throw new AIError('رفض النموذج الطلب. جرّب تعيد الصياغة.')
    if (res.stop_reason === 'max_tokens') throw new AIError('الرد انقطع. جرّب وصف أقصر.')
    const out = res.parsed_output
    if (!out) throw new AIError('ما قدرت أفهم الرد. جرّب مرة ثانية.')

    const items: MealItem[] = out.items.map((it) => {
      // prefer our curated values for foods we know (keeps Omani dishes consistent)
      const known = findFoodByName(it.name)
      return {
        id: uid(),
        name: it.name,
        qty: it.qty,
        unit: it.unit,
        gramsPerUnit: it.grams_per_unit || 1,
        per100: known ? { ...known.per100 } : it.per100,
        confidence: it.confidence,
        note: it.qty === null ? 'ما ذكرت الكمية — كم أكلت؟' : (it.note ?? undefined),
        portionOptions: it.portion_options.slice(0, 3),
        units: { ...(known?.units ?? {}), [it.unit]: it.grams_per_unit || 1 },
      }
    })
    return { type: out.meal_type, items, unknown: out.unknown, engine: 'ai' }
  } catch (e) {
    if (e instanceof AIError) throw e
    if (e instanceof Anthropic.AuthenticationError) throw new AIError('مفتاح API غير صحيح. راجعه في الإعدادات.')
    if (e instanceof Anthropic.PermissionDeniedError) throw new AIError('المفتاح ما عنده صلاحية لهذا النموذج.')
    if (e instanceof Anthropic.RateLimitError) throw new AIError('طلبات كثيرة. انتظر دقيقة وجرّب.')
    if (e instanceof Anthropic.APIConnectionError) throw new AIError('ما في اتصال بالإنترنت.')
    if (e instanceof Anthropic.APIError) throw new AIError(`خطأ من الخادم (${e.status ?? '?'})`)
    throw e
  }
}
