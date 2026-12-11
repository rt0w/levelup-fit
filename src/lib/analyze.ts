// Single entry point the UI calls: AI when a key is set, otherwise (or on failure) the offline parser.
import { parseMealLocal, type ParsedMeal } from './localParser'
import type { Settings } from './types'

export interface AnalyzeResult extends ParsedMeal {
  warning?: string
}

export async function analyzeText(text: string, settings: Settings | undefined): Promise<AnalyzeResult> {
  if (settings?.apiKey) {
    try {
      // loaded on demand so the app opens fast; the SDK is only needed with an API key
      const { parseMealAI } = await import('./ai')
      return await parseMealAI({ apiKey: settings.apiKey, model: settings.model, text })
    } catch (e) {
      const local = parseMealLocal(text)
      return { ...local, warning: `${e instanceof Error && e.name === 'AIError' ? e.message : 'تعذّر الاتصال بالذكاء الاصطناعي.'} استخدمت التحليل المحلي.` }
    }
  }
  return parseMealLocal(text)
}
