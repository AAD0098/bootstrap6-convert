// Every class in Bootstrap's own stylesheets is checked: none may be forgotten, and none invented.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { convertClass, SPACER, RADIUS, FONT, DISPLAY } from '../src/classes.js'
import { CONTEXT } from '../src/convert.js'
import { NOTES } from '../src/notes.js'

const { v5, v6, spacer5, spacer6, radius5, radius6, font5, font6 } = JSON.parse(fs.readFileSync(new URL('./classes.json', import.meta.url)))
const inV6 = new Set(v6)

test('every v5 class that v6 removed has a rule', () => {
  const missing = v5.filter((c) => !inV6.has(c) && !CONTEXT.has(c) && !convertClass(c))
  assert.deepEqual(missing, [])
})

test('every class the rules write exists in v6', () => {
  const bad = []
  for (const c of v5) for (const x of convertClass(c)?.to || []) if (!inV6.has(x) && !x.startsWith('print:')) bad.push(`${c} -> ${x}`)
  assert.deepEqual(bad, [])
})

test('print classes are still missing from the v6 stylesheet, so the note is still true', () => {
  assert.equal(v6.some((c) => c.startsWith('print:')), false)
})

test('a class removed without a replacement always has a note', () => {
  const silent = v5.filter((c) => { const r = convertClass(c); return r && !r.to.length && !r.id })
  assert.deepEqual(silent.sort(), ['alert-dismissible', 'carousel-item-end', 'carousel-item-next', 'carousel-item-prev',
    'carousel-item-start', 'collapsing', 'dropdown', 'dropdown-center', 'dropdown-menu-start', 'dropdown-toggle',
    'dropdown-toggle-split', 'dropend', 'dropstart', 'dropup', 'dropup-center', 'figure-img', 'form-check-label',
    'has-validation', 'link-underline', 'modal-dialog-centered', 'pointer-event', 'showing', 'was-validated'].sort())
})

test('spacing and radius keep their size in rem', () => {
  for (const k in SPACER) assert.equal(spacer6[SPACER[k]], spacer5[k], `spacer ${k}`)
  for (const k in RADIUS) if (k !== '5') assert.equal(radius6[RADIUS[k]], radius5[k], `radius ${k}`)
})

test('text gets the v6 size closest to the v5 one on a desktop, and on a phone when two tie', () => {
  const at = ([min, rem, vw, max], px) => Math.max(min * 16, Math.min(max * 16, rem * 16 + vw * px / 100))
  for (const [prefix, map] of [['fs', FONT], ['display', DISPLAY]]) {
    for (const k in map) {
      const { fluid, wide } = font5[`${prefix}-${k}`]
      const desktop = (size) => Math.abs(at(font6[size], 1280) - wide * 16)
      const phone = (size) => Math.abs(at(font6[size], 390) - at(fluid, 390))
      const best = Object.keys(font6).sort((x, y) => desktop(x) - desktop(y) || phone(x) - phone(y))[0]
      assert.equal(map[k], best, `${prefix}-${k}`)
    }
  }
})

test('every note id exists', () => {
  for (const c of v5) { const id = convertClass(c)?.id; if (id) assert.ok(NOTES[id], `${c}: ${id}`) }
})
