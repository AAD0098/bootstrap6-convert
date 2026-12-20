#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { convert } from '../src/convert.js'

const HELP = `bootstrap6-convert <file or folder>... [--write] [--format json] [--ext html,php,...]

Converts Bootstrap 5.3 markup to Bootstrap 6 (checked against 6.0.0-alpha.2).
Without --write nothing is saved: it only lists what it would change and what is left for you.

  --format json print one JSON report including unchanged files
  --write       save the converted files in place (commit first)
  --ext <list>  extensions to read in folders (default: html,htm,php,erb,twig,hbs,njk,jinja,vue,svelte,astro,jsx,tsx,cshtml)
  --help`
const SKIP = new Set(['node_modules', 'vendor', '.git', 'dist', 'build'])

const args = process.argv.slice(2)
let write = false
let json = false
let ext = 'html,htm,php,erb,twig,hbs,njk,jinja,vue,svelte,astro,jsx,tsx,cshtml'
const paths = []
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--write') write = true
  else if (args[i] === '--format') {
    if (args[++i] !== 'json') fail('--format expects json')
    json = true
  } else if (args[i] === '--ext') ext = args[++i] || ''
  else if (args[i] === '--help') { console.log(HELP); process.exit(0) } else if (args[i].startsWith('-')) fail(`unknown option ${args[i]}`)
  else paths.push(args[i])
}
if (!paths.length) fail('no files given')
const exts = new Set(ext.split(',').map((e) => '.' + e.trim().replace(/^\./, '')))

function fail (message) { console.error(`bootstrap6-convert: ${message}\n\n${HELP}`); process.exit(2) }

function * files (p, named = true) {
  let stat
  try { stat = fs.statSync(p) } catch { fail(`cannot read ${p}`) }
  if (stat.isDirectory()) {
    for (const e of fs.readdirSync(p, { withFileTypes: true })) {
      if (e.isSymbolicLink() || (e.isDirectory() && SKIP.has(e.name))) continue
      if (e.isDirectory() || e.isFile()) yield * files(path.join(p, e.name), false)
    }
  } else if (named || exts.has(path.extname(p))) yield p
}

const results = []
let total = 0
let changed = 0
for (const p of paths) {
  for (const f of files(p)) {
    total++
    const { html, changed: c, notes } = convert(fs.readFileSync(f, 'utf8'))
    const refuse = write && notes.some((n) => n.id === 'already-v6')
    if (c && !refuse) changed++
    if (c && write && !refuse) fs.writeFileSync(f, html)
    if (json) {
      results.push({ path: f, changed: c && !refuse, notes })
      continue
    }
    if (!c && !notes.length) continue
    console.log(`${f}${c ? (refuse ? ' (not saved: already has v6 classes)' : write ? ' (converted)' : ' (would change)') : ''}`)
    for (const n of notes) console.log(`  ${n.line}: ${n.level}: ${n.text}${n.detail ? ` [${n.detail}]` : ''}`)
  }
}
if (json) console.log(JSON.stringify({ files: results, total, changed, write }))
else console.log(`${total} files, ${changed} ${write ? 'converted' : 'would change'}`)
