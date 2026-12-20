// A small tag reader that keeps source positions. It is not an HTML validator: templates are full of
// half tags and loops, so an unmatched closing tag is skipped and everything else goes on.

const VOID = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '))
const RAW = new Set(['script', 'style', 'textarea', 'title'])
const TEMPLATE = [['<?', '?>'], ['<%', '%>'], ['{{', '}}'], ['{%', '%}'], ['{!!', '!!}'], ['${', '}']]

class Element {
  constructor (name, start, root, source) {
    Object.assign(this, { name, tag: name.toLowerCase(), start, root, source, attrs: [], children: [], parent: null })
    Object.assign(this, { classes: [], templates: [], add: [], drop: new Set(), set: {}, before: '', after: '', newClasses: [] })
  }

  attr (n) { return this.attrs.find((a) => a.name === n) }

  /** "\n" plus the indentation of this tag, or "" when it is not the first thing on its line. */
  get newline () {
    const a = this.source.lastIndexOf('\n', this.start - 1) + 1
    const pad = this.source.slice(a, this.start)
    return pad.trim() ? '' : '\n' + pad
  }

  get innerNewline () { return this.newline && this.newline + '  ' }
}

const skipTemplate = (s, i) => {
  for (const [open, close] of TEMPLATE) {
    if (!s.startsWith(open, i)) continue
    const e = s.indexOf(close, i + open.length)
    return e < 0 ? s.length : e + close.length
  }
  return 0
}

export function parse (s) {
  const root = { children: [], raw: [], tag: '' }
  const keep = [] // ranges whose indentation matters
  root.keep = (i) => keep.some(([a, b]) => i > a && i <= b)
  const stack = [root]
  let line = 1
  let counted = 0
  const lineAt = (i) => { while (counted < i) if (s[counted++] === '\n') line++; return line }

  let i = 0
  while ((i = s.indexOf('<', i)) >= 0) {
    if (s.startsWith('<!--', i)) { const e = s.indexOf('-->', i); if (e < 0) break; i = e + 3; continue }
    const t = skipTemplate(s, i)
    if (t) { i = t; continue }
    let m = /^<\/([a-zA-Z][\w:.-]*)\s*>/.exec(s.slice(i, i + 80))
    if (m) {
      const tag = m[1].toLowerCase()
      let k = stack.length - 1
      while (k > 0 && stack[k].tag !== tag) k--
      if (k > 0) { stack[k].close = { start: i, end: i + m[0].length }; stack.length = k; if (tag === 'pre') keep.push([stack.at(-1).children.at(-1).end, i]) }
      i += m[0].length
      continue
    }
    m = /^<([a-zA-Z][\w:.-]*)/.exec(s.slice(i, i + 80))
    if (!m) { i++; continue }
    const el = new Element(m[1], i, root, s)
    el.line = lineAt(i)
    const end = attributes(s, i + m[0].length, el)
    if (end < 0) { i += m[0].length; continue }
    el.end = end
    el.parent = stack.at(-1)
    el.parent.children.push(el)
    readClasses(el)
    el.void = VOID.has(el.tag) || s[end - 2] === '/'
    i = end
    if (el.void) continue
    if (RAW.has(el.tag)) {
      const close = new RegExp(`</${el.tag}\\s*>`, 'i').exec(s.slice(end))
      if (!close) break
      const at = end + close.index
      el.close = { start: at, end: at + close[0].length }
      if (el.tag === 'script' || el.tag === 'style') root.raw.push({ text: s.slice(end, at), line: lineAt(end) })
      keep.push([end, at])
      i = el.close.end
      continue
    }
    stack.push(el)
  }
  return root
}

function attributes (s, i, el) {
  while (i < s.length) {
    if (/\s/.test(s[i])) { i++; continue }
    if (s[i] === '>') return i + 1
    if (s[i] === '/' && s[i + 1] === '>') return i + 2
    if (s[i] === '<' && !skipTemplate(s, i)) return -1
    const t = skipTemplate(s, i)
    if (t) { i = t; continue }
    if (s[i] === '{') { i = braces(s, i); continue } // JSX spread
    const start = i
    while (i < s.length && !/[\s=>]/.test(s[i]) && !(s[i] === '/' && s[i + 1] === '>')) i = skipTemplate(s, i) || i + 1
    if (i === start) { i++; continue }
    const raw = s.slice(start, i)
    const a = { raw, name: raw.toLowerCase(), start, end: i, value: undefined, quote: '' }
    const eq = /^\s*=\s*/.exec(s.slice(i, i + 50))
    if (eq) {
      i += eq[0].length
      if (s[i] === '"' || s[i] === "'") {
        a.quote = s[i]
        const from = ++i
        while (i < s.length && s[i] !== a.quote) i = skipTemplate(s, i) || i + 1
        a.value = s.slice(from, i++)
      } else if (s[i] === '{' && !s.startsWith('{{', i)) {
        const from = i
        i = braces(s, i)
        a.expression = s.slice(from, i)
      } else {
        const from = i
        while (i < s.length && !/[\s>]/.test(s[i])) i = skipTemplate(s, i) || i + 1
        a.value = s.slice(from, i)
      }
      a.end = i
    }
    el.attrs.push(a)
  }
  return -1
}

function braces (s, i) {
  let depth = 0
  for (; i < s.length; i++) {
    if (s[i] === '{') depth++
    else if (s[i] === '}' && --depth === 0) return i + 1
    else if (s[i] === '"' || s[i] === "'" || s[i] === '`') { const e = s.indexOf(s[i], i + 1); if (e < 0) return s.length; i = e }
  }
  return i
}

function readClasses (el) {
  const dynamic = el.attrs.find((a) => (a.name === 'class' || a.name === 'classname') && a.expression) ||
    el.attrs.find((a) => [':class', 'v-bind:class', '[class]', '[ngclass]'].includes(a.name))
  if (dynamic) el.dynamic = (dynamic.expression || dynamic.value).slice(0, 60)
  const a = el.attrs.find((x) => (x.name === 'class' || x.name === 'classname') && x.value !== undefined)
  if (!a) return
  el.classAttr = a
  // Split on spaces, but never inside a template tag.
  let word = ''
  let template = false
  let i = 0
  const flush = () => {
    if (word) {
      if (template) { el.templates.push(word); if (/[\w-](<|\{|\$)|(>|\})[\w-]/.test(word)) el.dynamic = word.slice(0, 60) } else el.classes.push(word)
    }
    word = ''; template = false
  }
  while (i < a.value.length) {
    const t = skipTemplate(a.value, i)
    if (t) { word += a.value.slice(i, t); template = true; i = t; continue }
    if (/\s/.test(a.value[i])) flush()
    else word += a.value[i]
    i++
  }
  flush()
}

export function walk (el, fn) {
  if (el.tag) fn(el)
  for (const c of el.children) walk(c, fn)
}
