// Bootstrap 5 HTML in, Bootstrap 6 HTML out. Edits the text in place, so formatting, comments
// and template tags (PHP, ERB, Blade, Jinja, Handlebars, Vue...) stay as they were.
import { parse, walk } from './parse.js'
import { convertClass } from './classes.js'
import { NOTES } from './notes.js'

const THEME = /^(bg|text-bg)-(primary|secondary|success|danger|warning|info|light|dark)$/
const ICON = '<svg class="accordion-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" fill="none" ' +
  'stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="m2 5 6 6 6-6"/></svg>'

/** Classes whose result depends on the element or its neighbours; handled below, not in classes.js. */
export const CONTEXT = new Set(['ratio', 'btn-close-white', 'navbar-dark', 'dropdown-menu-dark', 'carousel-dark', 'table-dark',
  'form-check', 'form-check-input', 'form-switch', 'collapsed', 'card-title', 'card-text'])

const has = (el, ...cs) => cs.some((c) => el.classes.includes(c))

const find = (el, test) => { const out = []; walk(el, (e) => { if (e !== el && test(e)) out.push(e) }); return out }
const placement = (el, menu) => {
  const side = el && has(el, 'dropup', 'dropup-center') ? 'top' : el && has(el, 'dropend') ? 'end' : el && has(el, 'dropstart') ? 'start' : 'bottom'
  if (el && has(el, 'dropup-center', 'dropdown-center')) return side
  const parts = [side + (has(menu, 'dropdown-menu-end') ? '-end' : '-start')]
  for (const c of menu.classes) {
    const m = /^dropdown-menu-(sm|md|lg|xl|xxl)-(start|end)$/.exec(c)
    if (m) parts.push(`${m[1] === 'xxl' ? '2xl' : m[1]}:${side}-${m[2]}`)
  }
  return parts.join(' ')
}

export function convert (source) {
  const root = parse(source)
  const notes = []
  const note = (id, at, detail) => notes.push({ id, line: typeof at === 'number' ? at : at.line, detail })
  const all = find(root, () => true)

  // Already v6? Converting twice would move the spacing again.
  if (all.some((e) => e.classes.some((c) => /^(sm|md|lg|xl|2xl|hover|print):[a-z]/.test(c) || c === 'btn-solid'))) note('already-v6', 1)

  for (const el of all) structure(el, all, note)
  for (const el of all) if (!el.close) el.unwrap = false // no closing tag found: keep it
  for (const el of all) if (!el.unwrap) { attributes(el, note); classes(el, note) }
  for (const s of root.raw) scripts(s, note)
  for (const el of all) links(el, note)

  const html = print(source, all)
  notes.sort((a, b) => a.line - b.line)
  return { html, changed: html !== source, notes: notes.map((n) => ({ ...n, ...NOTES[n.id] })) }
}

// ---- markup that has another shape in v6 ----

function structure (el, all, note) {
  if (has(el, 'modal')) modal(el, note)
  if (el.classes.some((c) => /^offcanvas(-(sm|md|lg|xl|xxl))?$/.test(c))) dialog(el)
  if (has(el, 'accordion-item')) accordion(el, note)
  if (has(el, 'dropdown-menu')) menu(el, note)
  if (has(el, 'navbar-collapse')) navbar(el, all, note)
  if (has(el, 'form-check')) formCheck(el, note)
  if (has(el, 'btn-check') && el.tag === 'input') toggleButton(el, note)
  if (has(el, 'form-range') && el.tag === 'input') {
    el.drop.add('form-range'); el.add.push('form-range-input')
    el.before += '<div class="form-range">'; el.after += '</div>'
  }
  if (has(el, 'ratio')) {
    el.drop.add('ratio')
    for (const c of el.children) if (!has(c, 'w-100')) c.add.push('w-100', 'h-100')
  }
  if (has(el, 'breadcrumb-item')) {
    for (const a of el.children) if (a.tag === 'a') a.add.push('breadcrumb-link')
    const siblings = el.parent.children.filter((c) => has(c, 'breadcrumb-item'))
    if (siblings.indexOf(el) > 0) el.before += '<li class="breadcrumb-divider"></li>' + el.newline
    else if (siblings.length === 1) note('breadcrumb', el)
  }
  if (has(el, 'badge')) {
    for (const c of el.classes) {
      const m = THEME.exec(c)
      if (!m) continue
      el.drop.add(c)
      if (m[2] === 'light' || m[2] === 'dark') { el.add.push(m[2] === 'dark' ? 'theme-inverse' : 'theme-secondary'); note('light-dark', el, c) } else el.add.push('theme-' + m[2])
    }
    if (el.add.some((c) => c.startsWith('theme-'))) el.drop.add('text-dark').add('text-white')
  }
  if (has(el, 'carousel')) carousel(el, note)
  for (const dark of ['btn-close-white', 'navbar-dark', 'dropdown-menu-dark', 'carousel-dark', 'table-dark']) {
    if (has(el, dark)) { el.drop.add(dark); if (!el.attr('data-bs-theme')) el.set['data-bs-theme'] = 'dark' }
  }
  if (has(el, 'needs-validation')) { el.drop.add('needs-validation'); el.set['data-bs-validate'] = ''; el.set.novalidate = el.attr('novalidate') ? el.attr('novalidate').value ?? '' : undefined }
  if (has(el, 'valid-tooltip', 'invalid-tooltip') && !has(el, 'tooltip')) el.add.unshift('tooltip')
  if (el.tag === 'label' && has(el, 'form-check-label')) el.drop.add('form-check-label')
}

function dialog (el) {
  if (el.tag !== 'dialog') el.newTag = 'dialog'
  for (const a of ['tabindex', 'role', 'aria-modal', 'aria-hidden']) if (el.attr(a)) el.set[a] = null
  el.drop.add('show').add('fade')
}

function modal (el, note) {
  dialog(el)
  const inner = el.children.filter((c) => has(c, 'modal-dialog'))
  if (inner.length !== 1) return note('modal', el)
  const wrappers = [inner[0], ...inner[0].children.filter((c) => has(c, 'modal-content'))]
  for (const w of wrappers) {
    if (w.tag !== 'div') { w.drop.add('modal-dialog').add('modal-content'); note('modal-form', w); continue }
    const extra = w.attrs.filter((a) => !['class', 'role'].includes(a.name))
    if (extra.length) note('modal-attrs', w, extra.map((a) => a.name).join(', '))
    w.unwrap = true
    el.add.push(...w.classes.filter((c) => c !== 'modal-dialog' && c !== 'modal-content').flatMap((c) => {
      const r = convertClass(c)
      return r ? r.to : [c]
    }))
  }
}

function accordion (el, note) {
  const head = el.children.find((c) => has(c, 'accordion-header'))
  const button = head && head.children.find((c) => has(c, 'accordion-button'))
  const body = el.children.find((c) => has(c, 'accordion-collapse'))
  if (!button || !body || head.children.length !== 1) return note('accordion', el)
  for (const c of ['accordion-button', 'accordion-collapse', 'collapse', 'show']) { button.drop.add(c); body.drop.add(c) }
  el.newTag = 'details'
  const parent = body.attr('data-bs-parent')?.value
  if (parent) el.set.name = parent.replace(/^#/, '')
  if (has(body, 'show')) el.set.open = ''
  const id = body.attr('id')?.value
  if (id && !el.attr('id')) el.set.id = id
  head.unwrap = body.unwrap = true
  button.newTag = 'summary'
  button.drop.add('collapsed')
  button.add.push('accordion-header')
  for (const a of ['type', 'data-bs-toggle', 'data-bs-target', 'aria-expanded', 'aria-controls']) if (button.attr(a)) button.set[a] = null
  button.append = ICON
  note('accordion-heading', head)
}

function menu (el, note) {
  const wrapper = el.parent.tag ? el.parent : null
  const toggle = el.parent.children.find((c) => c.attr('data-bs-toggle')?.value === 'dropdown')
  const where = placement(wrapper, el)
  if (!toggle) note('menu-toggle', el)
  else if (where !== 'bottom-start' && !toggle.attr('data-bs-placement')) toggle.set['data-bs-placement'] = where
  if (toggle && has(toggle, 'dropdown-toggle')) note('caret', toggle)
  for (const c of el.classes) if (/^dropdown-menu-(?!dark)/.test(c)) el.drop.add(c)
  if (el.tag !== 'ul') return
  el.newTag = 'div'
  for (const li of el.children) {
    if (li.tag !== 'li') continue
    if (li.attrs.length) li.newTag = 'div'
    else li.unwrap = true
  }
}

function navbar (el, all, note) {
  const id = el.attr('id')?.value
  const togglers = all.filter((e) => e.attr('data-bs-toggle')?.value === 'collapse' && id &&
    [e.attr('data-bs-target')?.value, e.attr('href')?.value].includes('#' + id))
  if (el.tag !== 'div' || !togglers.length) return note('navbar-collapse', el)
  for (const t of togglers) {
    t.set['data-bs-toggle'] = 'drawer'
    if (t.attr('aria-expanded')) t.set['aria-expanded'] = null
    t.drop.add('collapsed')
    if (!has(t, 'btn-icon')) t.add.unshift('btn-icon')
  }
  el.newTag = 'dialog'
  el.drop.add('collapse').add('navbar-collapse').add('show')
  el.add.push('drawer', 'drawer-end')
  el.set['aria-label'] = el.attr('aria-label')?.value ?? 'Menu'
  const nl = el.innerNewline
  el.prepend = `${nl}<div class="drawer-header">${nl}  <button type="button" class="btn-close" data-bs-dismiss="drawer" aria-label="Close"></button>${nl}</div>${nl}<div class="drawer-body">`
  el.append = (nl ? '  ' : '') + '</div>' + el.newline
  for (const n of find(el, (e) => has(e, 'navbar-nav') && !has(e, 'nav'))) n.add.unshift('nav')
  note('navbar-drawer', el)
}

// v5 drew the controls, dots and captions on top of the slides. v6 stacks them unless told otherwise.
function carousel (el, note) {
  const dots = find(el, (e) => has(e, 'carousel-indicators'))
  const captions = find(el, (e) => has(e, 'carousel-caption'))
  const prev = find(el, (e) => has(e, 'carousel-control-prev'))[0]
  const next = find(el, (e) => has(e, 'carousel-control-next'))[0]
  if (prev || dots.length || captions.length) el.add.push('carousel-overlay')
  for (const d of dots) d.add.push('position-absolute', 'bottom-0', 'start-50', 'translate-middle-x', 'mb-7', 'z-2')
  for (const c of captions) {
    let p = c.parent
    while (p.tag && p !== el && !has(p, 'carousel-item')) p = p.parent
    if (has(p, 'carousel-item')) p.add.push('position-relative')
  }
  if (!prev || !next) return
  const siblings = prev.parent.children
  if (siblings.indexOf(next) !== siblings.indexOf(prev) + 1 || !next.close) return
  for (const b of [prev, next]) { b.drop.add('carousel-control-prev').add('carousel-control-next'); b.add.unshift('btn-icon', 'btn-subtle', 'theme-secondary') }
  prev.before += '<div class="carousel-overlay-controls">' + prev.newline
  next.after += next.newline + '</div>'
  note('carousel-controls-moved', prev)
}

function formCheck (el, note) {
  const input = find(el, (e) => e.tag === 'input' && has(e, 'form-check-input'))[0]
  el.drop.add('form-check').add('form-switch')
  if (!input) return note('form-check', el)
  el.add.push('form-field')
  if (has(el, 'form-switch')) {
    input.drop.add('form-check-input')
    input.set.role = 'switch'
    input.before += '<div class="switch">'
    input.after += '</div>'
  }
}

function toggleButton (el, note) {
  const siblings = el.parent.children
  const label = siblings[siblings.indexOf(el) + 1]
  if (label?.tag !== 'label' || label.attr('for')?.value !== el.attr('id')?.value) return note('btn-check', el)
  el.drop.add('btn-check')
  el.moveInto = label
  label.movedIn = el
  label.add.unshift('btn-check')
  label.set.for = null
}

// ---- attributes, classes, scripts ----

const RENAMED = { modal: 'dialog', offcanvas: 'drawer', dropdown: 'menu' }

function attributes (el, note) {
  for (const a of ['data-bs-toggle', 'data-bs-dismiss']) {
    const v = el.attr(a)?.value
    if (RENAMED[v] && !(a in el.set)) el.set[a] = RENAMED[v]
  }
  const ride = el.attr('data-bs-ride')
  if (ride) { el.set['data-bs-ride'] = null; if (ride.value !== 'false') el.set['data-bs-autoplay'] = 'true' }
  const wrap = el.attr('data-bs-wrap')
  if (wrap) { el.set['data-bs-wrap'] = null; el.set['data-bs-ends'] = wrap.value === 'false' ? 'stop' : 'wrap' }
  if (el.attr('data-bs-touch')) el.set['data-bs-touch'] = null
  if (el.attr('data-bs-animation') && has(el, 'toast')) { el.set['data-bs-animation'] = null; if (el.attr('data-bs-animation').value === 'false') el.add.push('toast-instant') }
  if (el.attr('data-bs-popper-config')) note('popper', el)
  if (el.attr('data-bs-spy') && (el.attr('data-bs-offset') || el.attr('data-bs-method'))) note('scrollspy', el)
  const style = el.attr('style')?.value
  if (style && /--bs-[\w-]+-rgb\b/.test(style)) note('rgb', el)
}

function classes (el, note) {
  const out = []
  const push = (c) => { if (!out.includes(c)) out.push(c) }
  for (const c of el.classes) {
    if (el.drop.has(c)) continue
    if (c === 'form-check-input') { push(el.attr('type')?.value === 'radio' ? 'radio' : 'check'); continue }
    if (c === 'form-switch') { push('switch'); note('form-check', el); continue }
    const r = convertClass(c)
    if (!r) { push(c); continue }
    if (r.id) note(r.id, el, c)
    for (const x of r.to) {
      if (x === 'text-center' && el.classes.some((y) => /^text-(start|end)$/.test(y))) continue
      if (x === 'fw-light' && el.classes.some((y) => y.startsWith('fw-'))) continue
      push(x)
    }
  }
  el.add.forEach(push)
  el.newClasses = out
  if (el.dynamic) note('dynamic', el, el.dynamic)
}

const JS = [
  [/\bbootstrap\.(Modal|Offcanvas|Dropdown)\b|\b(Modal|Offcanvas|Dropdown)\.getOr|\bnew (Modal|Offcanvas|Dropdown)\(/, 'js-names'],
  [/\.bs\.(modal|offcanvas|dropdown)\b/, 'js-events'],
  [/\bbootstrap\.[A-Z]\w+/, 'js-global'],
  [/was-validated|needs-validation/, 'js-validation'],
  [/popperConfig/, 'popper'],
  [/\$\([^)]*\)\.(modal|tooltip|popover|dropdown|collapse|tab|toast|carousel|offcanvas)\(/, 'jquery'],
  [/--bs-[\w-]+-rgb\b/, 'rgb'],
  [/(?<!\.bs)\.(modal|offcanvas|dropdown|btn-(?:primary|secondary|success|danger|warning|info|light|dark)|form-select|form-check|accordion-button)\b(?!\()/, 'css-selectors']
]

function scripts ({ text, line }, note) {
  const seen = new Set()
  text.split('\n').forEach((l, i) => {
    for (const [re, id] of JS) if (!seen.has(id) && re.test(l)) { seen.add(id); note(id, line + i) }
  })
}

function links (el, note) {
  const url = el.attr(el.tag === 'script' ? 'src' : 'href')?.value || ''
  if (el.tag === 'script' && /bootstrap[^/]*(\/|@5).*\.js|bootstrap(\.bundle)?(\.min)?\.js/.test(url) && el.attr('type')?.value !== 'module') note('script-tag', el)
  if (el.tag === 'link' && /bootstrap(-\w+)?\.rtl(\.min)?\.css/.test(url)) note('css-rtl', el)
  else if (el.tag === 'link' && /bootstrap@5/.test(url)) note('css-tag', el)
}

// ---- output ----

function print (source, all) {
  const edits = []
  const put = (start, end, text) => { if (start !== end || text) edits.push({ start, end, text, n: edits.length }) }
  const lineStart = (i) => source.lastIndexOf('\n', i - 1) + 1
  // Removes a tag, and its whole line when nothing else is on it.
  const erase = (start, end) => {
    const a = lineStart(start)
    let b = source.indexOf('\n', end)
    if (b < 0) b = source.length
    const alone = !source.slice(a, start).trim() && !source.slice(end, b).trim()
    if (alone) put(b === source.length && a ? a - 1 : a, Math.min(b + 1, source.length), '')
    else put(start, end, '')
  }
  const indentAt = (i) => /^[ \t]*/.exec(source.slice(i))[0].length
  const dedent = new Map()

  for (const el of all) {
    if (el.unwrap) {
      erase(el.start, el.end)
      erase(el.close.start, el.close.end)
      // Lines inside the wrapper move left by one level.
      const own = indentAt(lineStart(el.start))
      let i = source.indexOf('\n', el.end) + 1
      let step = null
      while (i > 0 && i < lineStart(el.close.start)) {
        const blank = /^[ \t]*(\r?\n|$)/.test(source.slice(i, i + 400))
        if (!blank) {
          step ??= Math.max(0, indentAt(i) - own)
          if (!el.root.keep(i)) dedent.set(i, (dedent.get(i) || 0) + step)
        }
        const n = source.indexOf('\n', i)
        i = n < 0 ? 0 : n + 1
      }
    }
  }
  for (const el of all) {
    if (el.unwrap) continue
    const tag = startTag(source, el)
    if (el.moveInto) { el.moved = tag; erase(el.start, el.end); continue }
    const text = el.before + (tag ?? source.slice(el.start, el.end)) + (el.prepend || '') + (el.void ? el.after : '')
    if (text !== source.slice(el.start, el.end)) put(el.start, el.end, text)
    if (el.movedIn) {
      const m = el.movedIn
      put(el.end, el.end, startTag(source, m) ?? source.slice(m.start, m.end))
    }
    if (el.close) {
      if (el.newTag || el.append) {
        const multi = el.append === ICON && source.slice(el.end, el.close.start).includes('\n')
        const at = multi ? lineStart(el.close.start) : el.close.start
        const pad = multi ? source.slice(at, el.close.start).slice(dedent.get(at) || 0) : ''
        put(at, el.close.start, multi ? pad + '  ' + el.append + '\n' + pad : el.append || '')
        put(el.close.start, el.close.end, `</${el.newTag || el.tag}>`)
      }
      if (el.after) put(el.close.end, el.close.end, el.after)
    }
  }
  for (const [i, n] of dedent) {
    const w = Math.min(n, indentAt(i))
    if (!edits.some((e) => e.start <= i && e.end > i)) put(i, i + w, '')
  }
  edits.sort((a, b) => a.start - b.start || a.end - b.end || a.n - b.n)
  let out = ''
  let at = 0
  for (const e of edits) {
    if (e.start < at) throw new Error(`overlapping edits at ${e.start}`)
    out += source.slice(at, e.start) + e.text
    at = e.end
  }
  return out + source.slice(at)
}

function startTag (source, el) {
  const cls = el.classAttr
  const same = cls && el.newClasses.join(' ') === el.classes.join(' ')
  const set = Object.entries(el.set).filter(([, v]) => v !== undefined)
  if (!el.newTag && !set.length && (cls ? same : !el.newClasses.length)) return null
  let out = '<' + (el.newTag || el.name)
  let at = el.start + 1 + el.name.length
  for (const a of el.attrs) {
    const gap = source.slice(at, a.start)
    at = a.end
    if (a === cls) {
      if (same) { out += gap + source.slice(a.start, a.end); continue }
      const value = [...el.newClasses, ...el.templates].join(' ')
      if (value) out += `${gap}${a.raw}=${a.quote || '"'}${value}${a.quote || '"'}`
      continue
    }
    if (a.name in el.set) {
      const v = el.set[a.name]
      if (v === null) continue
      if (v !== undefined) { out += gap + print1(a.raw, v, a.quote); continue }
    }
    out += gap + source.slice(a.start, a.end)
  }
  const end = source.slice(at, el.end)
  if (!cls && el.newClasses.length) out += ` class="${el.newClasses.join(' ')}"`
  for (const [k, v] of set) if (v !== null && !el.attr(k)) out += ' ' + print1(k, v)
  return out + end
}
const print1 = (k, v, q = '"') => v === '' ? k : `${k}=${q || '"'}${v}${q || '"'}`

