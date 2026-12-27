import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  PROMPT_CHIPS,
  NEGATIVE_PACKS,
  SURPRISE_PROMPTS,
  DEFAULT_EDIT_STATE,
  appendPromptClause,
  buildCanvasFilter
} from '../src/lib/promptCraft.ts'

test('appendPromptClause appends clauses cleanly and avoids duplicate entries', () => {
  assert.equal(appendPromptClause('', 'golden hour'), 'golden hour')
  assert.equal(appendPromptClause('cyberpunk alley', '35mm film'), 'cyberpunk alley, 35mm film')
  assert.equal(appendPromptClause('cyberpunk alley, 35mm film', '35mm FILM'), 'cyberpunk alley, 35mm film')
  assert.equal(appendPromptClause('portrait, ', 'bokeh'), 'portrait, bokeh')
})

test('buildCanvasFilter clamps values and applies LUT presets', () => {
  assert.equal(buildCanvasFilter(DEFAULT_EDIT_STATE), 'brightness(100%) contrast(100%) saturate(100%)')
  const noir = buildCanvasFilter({ brightness: 120, contrast: 130, saturate: 80, lut: 'noir', flipX: true })
  assert.ok(noir.includes('brightness(120%)'))
  assert.ok(noir.includes('grayscale(100%)'))
  const clamped = buildCanvasFilter({ brightness: 999, contrast: 5, saturate: -20, lut: 'cyber', flipX: false })
  assert.ok(clamped.includes('brightness(150%)'))
  assert.ok(clamped.includes('contrast(50%)'))
  assert.ok(clamped.includes('saturate(0%)'))
  assert.ok(clamped.includes('hue-rotate(190deg)'))
})

test('prompt craft library exposes lighting, camera, style chips, negative packs, and surprise prompts', () => {
  const groups = new Set(PROMPT_CHIPS.map((c) => c.group))
  assert.deepEqual([...groups].sort(), ['camera', 'lighting', 'style'])
  assert.ok(NEGATIVE_PACKS.length >= 3)
  assert.ok(SURPRISE_PROMPTS.length >= 4)
})
