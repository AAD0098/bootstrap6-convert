// Converts every .html under a folder and lists v5-only classes that are left without a note.
//   node tools/pages.js <folder>
import fs from 'node:fs'
import path from 'node:path'
import { convert } from '../src/convert.js'
import { parse, walk } from '../src/parse.js'

const { v5, v6 } = JSON.parse(fs.readFileSync(new URL('../test/classes.json', import.meta.url)))
const gone = new Set(v5.filter((c) => !v6.includes(c)))
const left = {}
const count = {}
let files = 0
for (const f of fs.readdirSync(process.argv[2], { recursive: true })) {
  if (!f.endsWith('.html')) continue
  const source = fs.readFileSync(path.join(process.argv[2], f), 'utf8')
  const t = Date.now()
  const { html, notes } = convert(source)
  if (Date.now() - t > 1000) console.log('slow', f, source.length, Date.now() - t)
  files++
  for (const n of notes) count[n.id] = (count[n.id] || 0) + 1
  walk(parse(html), (e) => e.classes.forEach((c) => { if (gone.has(c)) (left[c] ??= []).push(f) }))
  const balance = (s) => { let open = 0; const p = parse(s); walk(p, (e) => { if (!e.void && !e.close && !/^(li|p|td|tr|th|option|html|body)$/.test(e.tag)) open++ }); return open }
  if (balance(html) > balance(source)) console.log('more unclosed tags', f, balance(source), balance(html))
}
console.log(files, 'pages', count)
for (const [c, fs_] of Object.entries(left)) console.log(c, fs_.length, fs_[0])
