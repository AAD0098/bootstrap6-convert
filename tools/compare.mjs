// Opens every .html of a folder before and after converting, and compares each text: position, size, color, background.
//   npm i --no-save playwright && npx playwright install chromium-headless-shell
//   node tools/compare.mjs <v5 dist> <v6 dist> <folder> [width] [only files containing this]
// Pages must load a file called bootstrap.css or bootstrap.min.css; it is swapped for the one in the dist folder.
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
import { convert } from '../src/convert.js'

const [B5, B6, root] = process.argv.slice(2, 5).map((p) => path.resolve(p))
const width = +(process.argv[5] || 1280)
const only = process.argv[6]
const mime = { '.css': 'text/css', '.js': 'text/javascript', '.html': 'text/html', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg' }

const browser = await chromium.launch()
async function load (file, v) {
  const ctx = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: 'reduce' })
  const page = await ctx.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message.slice(0, 150)))
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url())
    if (u.host !== 'x.test') return r.abort()
    const p = path.join(root, decodeURIComponent(u.pathname))
    const base = path.basename(p)
    const dist = v === 5 ? B5 : B6
    if (/^bootstrap(\.min)?\.css$/.test(base)) return r.fulfill({ contentType: 'text/css', body: fs.readFileSync(dist + '/css/bootstrap.css') })
    if (/^bootstrap(\.bundle)?(\.min)?\.js$/.test(base)) return r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(dist + '/js/bootstrap.bundle.min.js') })
    if (p.endsWith('.html')) {
      let h = fs.readFileSync(p, 'utf8')
      if (v === 6) h = convert(h).html.replace(/<script([^>]*bootstrap[^>]*)>/g, '<script type="module"$1>')
      h = h.replace(/\sintegrity="[^"]*"/g, '')
      return r.fulfill({ contentType: 'text/html', body: h })
    }
    if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) return r.fulfill({ status: 404, body: '' })
    r.fulfill({ contentType: mime[path.extname(p)] || 'application/octet-stream', body: fs.readFileSync(p) })
  })
  await page.goto('http://x.test/' + file, { waitUntil: 'load' })
  await page.waitForTimeout(250)
  const data = await page.evaluate(() => {
    const out = []
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const rgb = (s) => { c.clearRect(0, 0, 1, 1); c.fillStyle = s; c.fillRect(0, 0, 1, 1); return [...c.getImageData(0, 0, 1, 1).data] }
    const push = (text, el, r) => {
      const s = getComputedStyle(el)
      let b = el; let bg = [255, 255, 255, 255]
      while (b) { const x = rgb(getComputedStyle(b).backgroundColor); if (x[3] > 200) { bg = x; break } b = b.parentElement }
      out.push({ text, vis: r.width > 1 && r.height > 1 && el.checkVisibility({ checkVisibilityCSS: true }), x: r.x, y: r.y + scrollY, w: r.width, h: r.height, fs: parseFloat(s.fontSize), fw: s.fontWeight, col: rgb(s.color), bg, cls: el.className?.baseVal ?? el.className, tag: el.tagName, pcls: el.parentElement?.className?.baseVal ?? el.parentElement?.className })
    }
    while (w.nextNode()) {
      const t = w.currentNode.data.replace(/\s+/g, ' ').trim()
      const el = w.currentNode.parentElement
      if (!t || /^(SCRIPT|STYLE|TITLE|NOSCRIPT|TEMPLATE)$/.test(el.tagName) || el.closest('svg')) continue
      const g = document.createRange(); g.selectNodeContents(w.currentNode)
      push(t.slice(0, 40), el, g.getBoundingClientRect())
    }
    for (const el of document.querySelectorAll('input,select,textarea,img,hr')) push(`<${el.tagName} ${el.id || el.name || el.placeholder || ''}>`, el, el.getBoundingClientRect())
    return { out, height: document.documentElement.scrollHeight, sw: document.documentElement.scrollWidth }
  })
  return { ...data, errors, page, ctx }
}
const far = (a, b) => Math.max(...[0, 1, 2].map((i) => Math.abs(a[i] - b[i])))
const agg = {}
const note = (k, f, d) => { (agg[k] ??= { n: 0, files: new Set(), ex: d }); agg[k].n++; agg[k].files.add(f) }
for (const f of fs.readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.html') && !f.includes('-rtl') && (!only || f.includes(only))).sort()) {
  const a = await load(f, 5); const b = await load(f, 6)
  const used = new Set(); let moved = 0; let n = 0; let maxdx = 0
  for (const x of a.out) {
    const i = b.out.findIndex((y, j) => !used.has(j) && y.text === x.text)
    if (i < 0) { note(`LOST ${x.tag}.${x.cls}`, f, x.text); continue }
    used.add(i); const y = b.out[i]
    if (x.vis !== y.vis) { note(`VIS ${x.vis}->${y.vis} ${x.tag}.${x.cls} < ${x.pcls}`, f, x.text); continue }
    if (!x.vis) continue
    n++
    const dx = Math.abs(x.x - y.x); maxdx = Math.max(maxdx, dx)
    if (dx > 12 || Math.abs(x.w - y.w) > 40) { moved++; if (only) console.log('  move', x.text, [x.x, x.y, x.w, x.h].map(Math.round), [y.x, y.y, y.w, y.h].map(Math.round), x.tag, x.cls) }
    const id = `${x.tag}.${x.cls} => ${y.tag}.${y.cls}`
    if (Math.abs(x.fs - y.fs) > 0.6) note(`FS ${x.fs}->${y.fs} ${id}`, f, x.text)
    if (far(x.col, y.col) > 70) note(`COL ${x.col.slice(0, 3)}->${y.col.slice(0, 3)} ${id}`, f, x.text)
    if (far(x.bg, y.bg) > 70) note(`BG ${x.bg.slice(0, 3)}->${y.bg.slice(0, 3)} ${id}`, f, x.text)
  }
  console.log(f.padEnd(34), 'texts', n, 'moved', moved, 'maxdx', Math.round(maxdx), 'height', a.height, '->', b.height, 'scrollW', a.sw, '->', b.sw, b.errors.length ? 'ERR ' + b.errors.join(' | ') : '')
  await a.ctx.close(); await b.ctx.close()
}
console.log('---')
for (const [k, v] of Object.entries(agg).sort((p, q) => q[1].n - p[1].n).slice(0, 90)) console.log(v.n, v.files.size, k, '|', v.ex, '|', [...v.files].slice(0, 3).join(','))
await browser.close()
