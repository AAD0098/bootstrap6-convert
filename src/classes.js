// Class rules from Bootstrap 5.3 to 6.0.0-alpha.2. One v5 class in, zero or more v6 classes out.
// Rules that depend on the element (modal, dropdown, forms...) live in convert.js.

const THEMES = 'primary|secondary|success|danger|warning|info'

// v5 key -> v6 key with the same size. Checked against both stylesheets in test/classes.test.js.
export const SPACER = { 0: '0', 1: '1', 2: '3', 3: '5', 4: '7', 5: '12' }
export const RADIUS = { 0: '0', 1: '3', 2: '4', 3: '5', 4: '9', 5: '9' }
// Closest size on a desktop; when two tie, the closest on a phone. The migration guide goes one step up for fs-1 to fs-3,
// display-2 and display-4 because it compares the smallest size of each clamp(); on a desktop that
// makes the text up to 25% bigger. Checked against both stylesheets in test/classes.test.js.
export const FONT = { 1: '3xl', 2: '2xl', 3: 'xl', 4: 'xl', 5: 'lg', 6: 'md' }
export const DISPLAY = { 1: '6xl', 2: '5xl', 3: '5xl', 4: '4xl', 5: '4xl', 6: '3xl' }

const INFIX = new RegExp('^(align-content|align-items|align-self|col|column-gap|d|flex|float|g|gap|gx|gy|' +
  'justify-content|m|mb|me|ms|mt|mx|my|object-fit|offset|order|p|pb|pe|ps|pt|px|py|row-cols|row-gap|sticky|text|' +
  'g-col|g-start|container|navbar-expand|table-responsive|list-group-horizontal|offcanvas)-(sm|md|lg|xl|xxl)(?:-(.+))?$')
const SPACING = /^([mp][tebsxy]?|gap|row-gap|column-gap|g|gx|gy)-([0-5])$/

const ok = (...to) => ({ to })
const check = (id, ...to) => ({ to, id })

const EXACT = {
  lead: check('lead', 'fs-lg', 'fw-light'),
  'lh-base': ok('lh-md'),
  clearfix: ok('d-flow-root'),
  'mw-100': ok('max-w-100'),
  'mh-100': ok('max-h-100'),
  'figure-img': ok(),
  'has-validation': ok(),
  'alert-dismissible': ok(),
  'navbar-light': ok(),
  'navbar-collapse': check('navbar-collapse'),
  'navbar-nav-scroll': check('removed'),
  'card-header-pills': check('removed'),
  'card-link': check('card-link'),
  'link-underline': ok(),
  'text-white': ok('fg-white'),
  'text-black': ok('fg-black'),
  'text-white-50': ok('fg-white', 'fg-opacity-50'),
  'text-black-50': ok('fg-black', 'fg-opacity-50'),
  'text-body': ok('fg-body'),
  'text-body-emphasis': ok('fg-body'),
  'link-body-emphasis': ok('fg-body'),
  'text-muted': ok('fg-secondary'),
  'text-body-secondary': ok('fg-secondary'),
  'text-body-tertiary': ok('fg-3'),
  'text-reset': ok('fg-reset'),
  'text-light': check('light-dark', 'fg-white'),
  'text-dark': check('light-dark', 'fg-black'),
  'text-light-emphasis': ok('fg-2'),
  'text-dark-emphasis': ok('fg-1'),
  'text-bg-light': check('light-dark', 'bg-1', 'fg-body'),
  'text-bg-dark': check('light-dark', 'bg-black', 'fg-white'),
  'link-light': check('light-dark', 'fg-white'),
  'link-dark': check('light-dark', 'fg-black'),
  'link-underline-light': check('light-dark'),
  'link-underline-dark': check('light-dark'),
  'bg-light': check('light-dark', 'bg-1'),
  'bg-dark': check('light-dark', 'bg-black'),
  'bg-light-subtle': ok('bg-1'),
  'bg-dark-subtle': ok('bg-3'),
  'bg-body-tertiary': ok('bg-1'),
  'bg-body-secondary': ok('bg-2'),
  'border-light': check('light-dark', 'border-subtle'),
  'border-dark': check('light-dark', 'border-black'),
  'border-light-subtle': ok('border-muted'),
  'border-dark-subtle': ok('border-emphasized'),
  'btn-light': check('light-dark', 'btn-subtle', 'theme-secondary'),
  'btn-dark': check('light-dark', 'btn-solid', 'theme-inverse'),
  'btn-outline-light': check('light-dark', 'btn-outline', 'theme-secondary'),
  'btn-outline-dark': check('light-dark', 'btn-outline', 'theme-inverse'),
  'alert-light': check('light-dark', 'theme-secondary'),
  'alert-dark': check('light-dark', 'theme-inverse'),
  'table-light': check('light-dark', 'theme-secondary'),
  'list-group-item-light': check('light-dark', 'theme-secondary'),
  'list-group-item-dark': check('light-dark', 'theme-inverse'),
  'focus-ring-light': check('light-dark', 'theme-secondary'),
  'focus-ring-dark': check('light-dark', 'theme-inverse'),
  'spinner-border-sm': ok('spinner-sm'),
  'spinner-grow-sm': ok('spinner-sm'),
  'form-select': ok('form-control'),
  'form-select-sm': ok('form-control-sm'),
  'form-select-lg': ok('form-control-lg'),
  'form-check-label': ok(),
  'form-check-inline': check('check-inline'),
  'form-check-reverse': check('removed'),
  'was-validated': ok(),
  'carousel-control-prev-icon': ok('carousel-icon-prev'),
  'carousel-control-next-icon': ok('carousel-icon-next'),
  'carousel-control-prev': check('carousel-controls', 'btn-icon'),
  'carousel-control-next': check('carousel-controls', 'btn-icon'),
  'carousel-caption': check('carousel-caption', 'position-absolute', 'bottom-0', 'start-50', 'translate-middle-x',
    'w-75', 'py-6', 'mb-6', 'fg-white', 'text-center'),
  'accordion-collapse': check('accordion'),
  'accordion-button': check('accordion'),
  'modal-dialog': check('modal'),
  'modal-content': check('modal'),
  'modal-dialog-centered': ok(),
  'modal-dialog-scrollable': ok('dialog-scrollable'),
  'modal-static': ok('dialog-static'),
  'modal-xxl': ok('dialog-2xl'),
  'modal-backdrop': check('backdrop'),
  'offcanvas-backdrop': check('backdrop'),
  'dropdown-toggle': ok(),
  'dropdown-toggle-split': ok(),
  'dropdown-item-text': ok('menu-text'),
  'dropdown-menu-start': ok(),
  dropdown: ok(),
  'dropdown-center': ok(),
  dropup: ok(),
  'dropup-center': ok(),
  dropend: ok(),
  dropstart: ok()
}

// Classes that Bootstrap's own JavaScript adds. They should not be in the markup.
const RUNTIME = new Set(['collapsing', 'showing', 'pointer-event', 'carousel-item-start', 'carousel-item-end',
  'carousel-item-next', 'carousel-item-prev'])

// v6 opacity utilities go in steps of 10; 25 and 75 have no equal.
const tens = (n) => String(n === '25' ? 30 : n === '75' ? 80 : n)
const opacity = (n, ...to) => /[27]5/.test(n) ? check('opacity', ...to) : ok(...to)

const PATTERNS = [
  [/^d-print-(.+)$/, (m) => check('print', 'print:d-' + m[1])],
  [/^fs-([1-6])$/, (m) => m[1] === '4' ? check('fs-4', 'fs-xl') : ok('fs-' + FONT[m[1]])],
  [/^display-([1-6])$/, (m) => check('display', 'fs-' + DISPLAY[m[1]], 'fw-light')],
  [/^rounded-(top-|end-|bottom-|start-)?([0-5])$/, (m) => m[2] === '5'
    ? check('rounded-5', 'rounded-' + (m[1] || '') + '9') : ok('rounded-' + (m[1] || '') + RADIUS[m[2]])],
  [/^(m[a-z]?)-n([1-5])$/, (m) => /^m[se]$/.test(m[1]) && m[2] < 3 ? ok(`${m[1]}--${m[2]}`) : check('negative-margin')],
  [new RegExp(`^text-(${THEMES})$`), (m) => ok('fg-' + m[1])],
  [new RegExp(`^text-(${THEMES})-emphasis$`), (m) => ok('fg-emphasis-' + m[1])],
  [new RegExp(`^text-bg-(${THEMES})$`), (m) => ok('bg-' + m[1], 'fg-contrast-' + m[1])],
  [new RegExp(`^(bg|border)-(${THEMES})-subtle$`), (m) => ok(`${m[1]}-subtle-${m[2]}`)],
  [/^(bg|border|text)-opacity-(10|25|50|75|100)$/, (m) => opacity(m[2], `${m[1] === 'text' ? 'fg' : m[1]}-opacity-${tens(m[2])}`)],
  [/^link-opacity-(10|25|50|75|100)(-hover)?$/, (m) => opacity(m[1], `${m[2] ? 'hover:' : ''}link-${tens(m[1])}`)],
  [/^link-offset-([123])(-hover)?$/, (m) => ok(`${m[2] ? 'hover:' : ''}underline-offset-${m[1]}`)],
  [/^link-underline-opacity-(0|10|25|50|75|100)(-hover)?$/, (m) => m[1] === '0'
    ? check('underline-0', ...(m[2] ? [] : ['text-decoration-none']))
    : opacity(m[1], `${m[2] ? 'hover:' : ''}underline-opacity-${tens(m[1])}`)],
  [new RegExp(`^link-underline-(${THEMES})$`), (m) => ok('underline-' + m[1])],
  [new RegExp(`^link-(${THEMES})$`), (m) => check('link-color', 'fg-' + m[1])],
  [/^opacity-(\d+)-hover$/, (m) => ok('hover:opacity-' + m[1])],
  [new RegExp(`^btn-(${THEMES})$`), (m) => ok('btn-solid', 'theme-' + m[1])],
  [new RegExp(`^btn-outline-(${THEMES})$`), (m) => ok('btn-outline', 'theme-' + m[1])],
  [new RegExp(`^(?:alert|table|list-group-item|focus-ring)-(${THEMES})$`), (m) => ok('theme-' + m[1])],
  [/^modal-fullscreen-(sm|md|lg|xl|xxl)-down$/, (m) => ok(bp(m[1]) + '-down:dialog-fullscreen')],
  [/^modal-(sm|lg|xl|fullscreen|header|body|footer|title)$/, (m) => ok('dialog-' + m[1])],
  [/^modal$/, () => ok('dialog')],
  [/^offcanvas(-(?:start|end|top|bottom|header|body|title))?$/, (m) => ok('drawer' + (m[1] || ''))],
  [/^dropdown-(menu|item|divider|header)$/, (m) => ok(m[1] === 'menu' ? 'menu' : 'menu-' + m[1])],
  [/^dropdown-menu-(?:(?:sm|md|lg|xl|xxl)-)?(?:start|end)$/, () => check('menu-placement')]
]

const bp = (name) => name === 'xxl' ? '2xl' : name

/** Returns {to: [classes], id?: note id}, or null when the class is the same in v6. */
export function convertClass (c) {
  if (Object.hasOwn(EXACT, c)) return EXACT[c]
  if (RUNTIME.has(c)) return ok()
  let m = INFIX.exec(c)
  // col-sm and friends: "text-lg" is not v5, "btn-sm" never gets here.
  if (m && !(m[1] === 'text' && !/^(start|center|end)$/.test(m[3] || ''))) {
    const base = m[1] + (m[3] ? '-' + m[3] : '')
    const inner = convertClass(base)
    const to = inner ? inner.to : [base]
    return { to: to.map((x) => `${bp(m[2])}:${x}`), id: inner?.id || (QUERY.test(base) ? 'container-query' : undefined) }
  }
  m = SPACING.exec(c)
  if (m) return SPACER[m[2]] === m[2] ? null : ok(`${m[1]}-${SPACER[m[2]]}`)
  for (const [re, fn] of PATTERNS) {
    m = re.exec(c)
    if (!m) continue
    const r = fn(m)
    return r.to.length === 1 && r.to[0] === c && !r.id ? null : r
  }
  return null
}
const QUERY = /^(navbar-expand|list-group-horizontal|g-col-.*)$/
