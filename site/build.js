// node site/build.js <out>: the page, with the class table generated from the same rules the converter uses.
import fs from 'node:fs'
import path from 'node:path'
import { convertClass } from '../src/classes.js'
import { NOTES } from '../src/notes.js'

const here = new URL('.', import.meta.url).pathname
const out = process.argv[2] || 'dist'
const { v5, v6 } = JSON.parse(fs.readFileSync(path.join(here, '../test/classes.json')))
const inV6 = new Set(v6)
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

// Handled with the element around them, so they have no entry in classes.js.
const BY_HAND = {
  'form-check': ['form-field', 'The wrapper.'],
  'form-check-input': ['check or radio', 'On the input itself, by its type. Switches get a .switch wrapper instead.'],
  'form-switch': ['switch', 'On a new element around the input.'],
  'modal-dialog': ['', 'Remove this element; its size classes go on the <dialog>.'],
  'modal-content': ['', 'Remove this element.'],
  'accordion-button': ['', 'The button becomes <summary class="accordion-header">.'],
  'accordion-collapse': ['', 'Remove this element; the item becomes <details>.'],
  'navbar-collapse': ['drawer', 'Now a <dialog class="drawer"> with .drawer-header and .drawer-body.'],
  ratio: ['', 'Keep .ratio-16x9 and the others. The child needs .w-100 and .h-100.'],
  'btn-close-white': ['', 'Use data-bs-theme="dark".'],
  'navbar-dark': ['', 'Use data-bs-theme="dark".'],
  'dropdown-menu-dark': ['', 'Use data-bs-theme="dark".'],
  'carousel-dark': ['', 'Use data-bs-theme="dark".'],
  'table-dark': ['', 'Use data-bs-theme="dark".'],
  'card-title': ['', 'No styles in v6. You can leave it.'],
  'card-text': ['', 'No styles in v6. You can leave it.'],
  'dropdown-menu-end': ['', 'Use data-bs-placement="bottom-end" on the toggle.'],
  collapsed: ['', 'Style [aria-expanded="false"] instead.']
}

const RESPONSIVE = /-(sm|md|lg|xl|xxl)(-|$)/
const rows = []
for (const c of v5) {
  const r = convertClass(c)
  if (!r && !BY_HAND[c]) continue
  // One line per family is enough for breakpoints; the pattern is explained above the table.
  if (RESPONSIVE.test(c) && !/^(form-select|spinner|modal)/.test(c)) continue
  const [to, why] = BY_HAND[c] || [r.to.join(' '), r.id ? NOTES[r.id].text : '']
  rows.push(`<tr id="${esc(c)}"${inV6.has(c) ? ' class="silent"' : ''}><td><a href="#${esc(c)}"><code>${esc(c)}</code></a></td><td>${to ? `<code>${esc(to)}</code>` : 'removed'}</td>` +
    `<td>${inV6.has(c) ? 'Still exists in v6, with another size. ' : ''}${esc(why)}</td></tr>`)
}

fs.rmSync(out, { recursive: true, force: true })
fs.mkdirSync(path.join(out, 'src'), { recursive: true })
for (const f of fs.readdirSync(path.join(here, '../src'))) fs.copyFileSync(path.join(here, '../src', f), path.join(out, 'src', f))
for (const f of ['app.js', 'style.css']) fs.copyFileSync(path.join(here, f), path.join(out, f))
fs.writeFileSync(path.join(out, 'index.html'),
  fs.readFileSync(path.join(here, 'index.html'), 'utf8').replace('<!-- rows -->', () => rows.join('\n')).replace('<!-- count -->', rows.length))
fs.writeFileSync(path.join(out, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://jesusborobia3.github.io/bootstrap6-convert/</loc></url></urlset>\n')
console.log(`${rows.length} rows`)
