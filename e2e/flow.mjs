// End-to-end check of phase 1: onboarding → voice meal → review/missing qty → save → edit → delete/undo → AI path.
// Run: npm run build && npx vite preview --port 4173 & node e2e/flow.mjs
import { createRequire } from 'node:module'
const { chromium, devices } = createRequire(import.meta.url)('playwright')
import assert from 'node:assert/strict'

const URL = process.env.URL ?? 'http://localhost:4173/'
const SHOTS = process.env.SHOTS ?? 'e2e/shots'
const b = await chromium.launch()
const ctx = await b.newContext({ ...devices['iPhone 14'], locale: 'ar-OM' })
// fake speech recognition: "hears" whatever window.__say holds
await ctx.addInitScript(() => {
  window.__say = 'تغديت صحن رز مع دجاج مشوي وسلطة وشربت لبن'
  class FakeRec {
    start() {
      setTimeout(() => {
        const r = [{ transcript: window.__say }]; r.isFinal = true
        this.onresult?.({ resultIndex: 0, results: [r] })
      }, 300)
    }
    stop() { setTimeout(() => this.onend?.(), 50) }
    abort() { this.onend?.() }
  }
  window.webkitSpeechRecognition = FakeRec
  window.SpeechRecognition = FakeRec
})
const p = await ctx.newPage()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
const kcalLeft = async () => (await p.getByTestId('kcal-left').innerText()).replace(/,/g, '')
const shot = (n) => p.screenshot({ path: `${SHOTS}/${n}.png` })

await p.goto(URL)
// 1. onboarding
await p.getByPlaceholder('مثلاً: عبدالله').fill('بطل')
await p.getByText('ابدأ اللعبة').click()
// today's target = 2000 ± training/rest-day shift
const T = Number((await p.getByTestId('hero').locator('b.num').first().innerText()).replace(/,/g, ''))
assert.ok([2200, 1850].includes(T), 'target should be 2000 +200 (training) or −150 (rest), got ' + T)
assert.equal(await kcalLeft(), String(T))
console.log(`✓ onboarding → today's target ${T} kcal`)

// 2. voice meal
await p.getByTestId('mic').click()
await p.getByText('تغديت صحن رز').waitFor()
await p.getByRole('button', { name: 'وقف' }).click({ force: true })
await p.getByTestId('analyze').click()
await p.getByTestId('item').first().waitFor()
const names = await p.getByTestId('item').locator('.n').allInnerTexts()
assert.deepEqual(names, ['رز أبيض مطبوخ', 'دجاج مشوي (صدر)', 'سلطة خضار', 'لبن'])
assert.ok(await p.getByTestId('save').isDisabled(), 'save must be blocked while quantities are missing')
await shot('1-review-missing')
console.log('✓ voice → 4 items, save blocked until missing quantities answered')

// 3. answer missing quantities
await p.getByRole('button', { name: /^وسط 150g/ }).click() // chicken
await p.getByRole('button', { name: /^وسط 1 صحن/ }).click() // salad
await p.getByRole('button', { name: /^وسط 250ml/ }).click() // laban
const total = Number(await p.getByTestId('meal-total').innerText())
assert.equal(total, 260 + 248 + 45 + 113)
assert.ok(await p.getByTestId('save').isEnabled())
await shot('2-review-ready')
await p.getByTestId('save').click()
await p.getByText('انحفظ غداء').waitFor()
assert.equal(await kcalLeft(), String(T - total))
await shot('3-home-toast')
console.log(`✓ saved ${total} kcal → dashboard ${await kcalLeft()} left + toast`)

// 4. edit: rice 1 → 2 plates
await p.getByTestId('meal-row').click()
await p.getByLabel('كمية رز أبيض مطبوخ').fill('2')
await p.getByTestId('save').click()
await p.getByText('انحفظ التعديل').waitFor()
assert.equal(await kcalLeft(), String(T - total - 260))
console.log(`✓ edit rice ×2 → ${await kcalLeft()} left`)

// 5. typed meal + add ingredient
await p.getByTestId('type').click()
await p.getByTestId('meal-text').fill('فطرت ٣ بيضات وخبز رخال حبتين')
await p.getByTestId('analyze').click()
await p.getByTestId('item').first().waitFor()
await p.getByPlaceholder(/أضف مكوّن/).fill('2 ملعقة زيت زيتون')
await p.getByRole('button', { name: 'أضف', exact: true }).click()
await p.waitForFunction(() => document.querySelectorAll('[data-testid=item]').length === 3)
await p.getByTestId('save').click()
await p.getByText('انحفظ فطور').waitFor()
assert.equal(await p.getByTestId('meal-row').count(), 2)
console.log('✓ typed breakfast + added ingredient')

// 6. delete + undo + delete
await p.getByTestId('meal-row').filter({ hasText: 'فطور' }).click()
await p.getByRole('button', { name: /احذف$/ }).click()
await p.getByTestId('confirm-delete').click()
await p.getByText('انحذف فطور').waitFor()
assert.equal(await p.getByTestId('meal-row').count(), 1)
await p.getByRole('button', { name: 'تراجع' }).click()
await p.waitForFunction(() => document.querySelectorAll('[data-testid=meal-row]').length === 2)
console.log('✓ delete → undo restores meal')
await p.getByTestId('meal-row').filter({ hasText: 'فطور' }).click()
await p.getByRole('button', { name: /احذف$/ }).click()
await p.getByTestId('confirm-delete').click()
await p.waitForFunction(() => document.querySelectorAll('[data-testid=meal-row]').length === 1)
console.log('✓ delete again → gone')

// 7. water
await p.getByLabel('زيد كوب').click(); await p.getByLabel('زيد كوب').click()
await p.getByTestId('water').getByText('0.5 / 3.5L').or(p.getByTestId('water').filter({ hasText: '0.5 / 3.5L' })).first().waitFor()
console.log('✓ water +500ml')

// 8. custom food: unknown word → add it once → recognised next time
await p.getByTestId('type').click()
await p.getByTestId('meal-text').fill('اكلت كنافة')
await p.getByTestId('analyze').click()
await p.getByRole('button', { name: '➕ كنافه' }).click()
await p.getByLabel('اسم الأكلة').fill('كنافة')
await p.getByLabel('الوحدة').last().selectOption('قطعة')
await p.getByLabel('سعرات').fill('450')
await p.getByLabel('بروتين g').fill('7')
await p.getByLabel('كارب g').fill('55')
await p.getByLabel('دهون g').fill('22')
await p.getByTestId('save-food').click()
assert.equal(Number(await p.getByTestId('meal-total').innerText()), 450)
await p.getByRole('button', { name: 'إلغاء', exact: true }).click()
await p.getByTestId('type').click()
await p.getByTestId('meal-text').fill('اكلت قطعتين كنافة')
await p.getByTestId('analyze').click()
await p.getByTestId('item').first().waitFor()
assert.equal(Number(await p.getByTestId('meal-total').innerText()), 900)
await p.getByRole('button', { name: 'إلغاء', exact: true }).click()
console.log('✓ custom food added from an unknown word, recognised next time (2 × 450)')

// 9. gym: start push, log sets, rest timer, finish, rotation, progression
await p.getByTestId('tab-workouts').click()
await p.getByTestId('start-next').click()
const bench = p.getByTestId('exercise').first()
assert.match(await bench.innerText(), /بنش برس بالبار/)
await p.getByLabel('وزن بنش برس بالبار 1').fill('60')
for (let i = 1; i <= 4; i++) {
  await p.getByLabel(`تكرار بنش برس بالبار ${i}`).fill('8')
  await p.getByLabel(`تم بنش برس بالبار ${i}`).click()
}
await p.getByTestId('rest').waitFor()
await shot('5-workout')
await p.getByRole('button', { name: 'تخطّي' }).click()
await p.getByLabel('وزن رفرفة جانبي دمبل 1').fill('10')
await p.getByLabel('تم رفرفة جانبي دمبل 1').click()
await p.getByRole('button', { name: 'تخطّي' }).click()
await p.getByTestId('finish').click()
await p.getByTestId('confirm-finish').click()
await p.getByText('خلصت تمرين دفع').waitFor()
assert.equal(await p.getByTestId('history').count(), 1)
assert.match(await p.getByTestId('day').filter({ hasText: 'سحب' }).innerText(), /الجاي/)
await p.waitForTimeout(4500); await shot('6-workouts')
console.log('✓ workout saved (5 sets) → next in rotation is سحب')
await p.getByRole('button', { name: 'ابدأ دفع' }).click()
assert.match(await p.getByTestId('exercise').first().innerText(), /زيد الوزن إلى 62.5kg/)
assert.equal(await p.getByLabel('وزن بنش برس بالبار 1').inputValue(), '62.5')
console.log('✓ progression: 4×8 @60kg → suggests 62.5kg')
await p.getByRole('button', { name: 'إلغاء التمرين' }).click()
await p.getByRole('button', { name: 'نعم، الغِ' }).click()
await p.getByRole('button', { name: /اليوم/ }).last().click()
await p.getByTestId('workout-card').getByText('خلصت تمرين دفع').waitFor()
await shot('7-home-gym')
console.log('✓ dashboard shows today\'s workout done')

// 10. AI path (Claude API mocked): unknown dish understood via structured output
await p.route('https://api.anthropic.com/**', async (route) => {
  const body = JSON.parse(route.request().postData())
  assert.equal(body.model, 'claude-haiku-5-5')
  assert.equal(body.output_config.format.type, 'json_schema')
  const out = { meal_type: 'snack', unknown: [], items: [{ name: 'بسبوسة', qty: null, unit: 'قطعة', grams_per_unit: 120, per100: { kcal: 380, protein: 6, carbs: 45, fat: 19 }, confidence: 'medium', note: null, portion_options: [{ label: 'صغير', qty: 1, unit: 'قطعة' }, { label: 'وسط', qty: 1.5, unit: 'قطعة' }, { label: 'كبير', qty: 2, unit: 'قطعة' }] }] }
  await route.fulfill({ contentType: 'application/json', body: JSON.stringify({ id: 'msg_test', type: 'message', role: 'assistant', model: body.model, content: [{ type: 'text', text: JSON.stringify(out) }], stop_reason: 'end_turn', stop_sequence: null, usage: { input_tokens: 500, output_tokens: 200 } }) })
})
await p.getByRole('button', { name: /الإعدادات/ }).click()
await p.getByPlaceholder('sk-ant-...').fill('sk-ant-test')
await p.getByRole('button', { name: 'احفظ', exact: true }).click()
await p.getByTestId('type').click()
await p.getByTestId('meal-text').fill('اكلت بسبوسة')
await p.getByTestId('analyze').click()
await p.getByText('بسبوسة').waitFor()
await p.getByRole('button', { name: 'كبير', exact: true }).click()
assert.equal(Number(await p.getByTestId('meal-total').innerText()), Math.round(380 * 2.4))
await p.getByTestId('save').click()
await p.getByText('انحفظ سناك').waitFor()
console.log('✓ AI path: Claude structured output → review → saved')
await shot('4-home-final')

assert.deepEqual(errors, [], 'no page errors')
console.log('ALL PASSED')
await b.close()
