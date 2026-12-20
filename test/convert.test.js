import test from 'node:test'
import assert from 'node:assert/strict'
import { convert } from '../src/convert.js'

const eq = (from, to) => assert.equal(convert(from).html, to)
const ids = (s) => convert(s).notes.map((n) => n.id)

test('responsive, spacing, colors and buttons', () => {
  eq('<div class="col-md-6 p-3 mb-lg-4 d-none d-xxl-block">', '<div class="md:col-6 p-5 lg:mb-7 d-none 2xl:d-block">')
  eq('<p class="text-muted text-md-center fs-5">', '<p class="fg-secondary md:text-center fs-lg">')
  eq('<a class="btn btn-primary btn-sm">x</a>', '<a class="btn btn-solid theme-primary btn-sm">x</a>')
  eq('<span class="badge bg-danger rounded-pill">1</span>', '<span class="badge rounded-pill theme-danger">1</span>')
  eq('<span class="badge text-bg-warning">1</span>', '<span class="badge theme-warning">1</span>')
})

test('what does not change is not touched, whatever the formatting', () => {
  const s = '<!DOCTYPE html>\n<DIV   class=\'row   g-0\'  data-x = y>\n<!-- <p class="p-3"> --><img src=a.png>\n</DIV>'
  assert.deepEqual([convert(s).html, convert(s).changed], [s, false])
})

test('modal becomes one dialog', () => {
  const { html, notes } = convert(`<div class="modal fade" id="m" tabindex="-1" aria-labelledby="t" aria-hidden="true">
  <div class="modal-dialog modal-lg modal-dialog-centered">
    <div class="modal-content">
      <div class="modal-header">
        <h1 class="modal-title fs-5" id="t">Title</h1>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
      </div>
      <div class="modal-body">
        Text
      </div>
    </div>
  </div>
</div>`)
  assert.equal(html, `<dialog class="dialog dialog-lg" id="m" aria-labelledby="t">
  <div class="dialog-header">
    <h1 class="dialog-title fs-lg" id="t">Title</h1>
    <button type="button" class="btn-close" data-bs-dismiss="dialog" aria-label="Close"></button>
  </div>
  <div class="dialog-body">
    Text
  </div>
</dialog>`)
  assert.deepEqual(notes, [])
})

test('a form used as modal-content stays', () => {
  const s = convert('<div class="modal"><div class="modal-dialog modal-fullscreen-sm-down"><form class="modal-content" action="/x"><div class="modal-body"></div></form></div></div>')
  assert.equal(s.html, '<dialog class="dialog sm-down:dialog-fullscreen"><form action="/x"><div class="dialog-body"></div></form></dialog>')
  assert.deepEqual(s.notes.map((n) => n.id), ['modal-form'])
})

test('dropdown becomes a menu next to its toggle', () => {
  eq(`<div class="dropdown">
  <button class="btn btn-secondary dropdown-toggle" type="button" data-bs-toggle="dropdown" aria-expanded="false">Menu</button>
  <ul class="dropdown-menu dropdown-menu-end">
    <li><a class="dropdown-item" href="#">Action</a></li>
    <li><hr class="dropdown-divider"></li>
  </ul>
</div>`, `<div>
  <button class="btn btn-solid theme-secondary" type="button" data-bs-toggle="menu" aria-expanded="false" data-bs-placement="bottom-end">Menu</button>
  <div class="menu">
    <a class="menu-item" href="#">Action</a>
    <hr class="menu-divider">
  </div>
</div>`)
  eq('<li class="nav-item dropup"><a class="nav-link" data-bs-toggle="dropdown">x</a><div class="dropdown-menu dropdown-menu-lg-end"></div></li>',
    '<li class="nav-item"><a class="nav-link" data-bs-toggle="menu" data-bs-placement="top-start lg:top-end">x</a><div class="menu"></div></li>')
})

test('carousel controls, dots and captions stay on top of the slides', () => {
  const s = `<div id="c" class="carousel slide">
  <div class="carousel-indicators"><button data-bs-target="#c" data-bs-slide-to="0"></button></div>
  <div class="carousel-inner">
    <div class="carousel-item active"><div class="container"><div class="carousel-caption">Hi</div></div></div>
  </div>
  <button class="carousel-control-prev" type="button" data-bs-target="#c" data-bs-slide="prev"></button>
  <button class="carousel-control-next" type="button" data-bs-target="#c" data-bs-slide="next"></button>
</div>`
  const { html, notes } = convert(s)
  assert.match(html, /<div class="carousel-overlay-controls">\s*<button class="btn-icon btn-subtle theme-secondary"[^>]*"prev"><\/button>\s*<button class="btn-icon btn-subtle theme-secondary"[^>]*"next"><\/button>\s*<\/div>\s*<\/div>$/)
  assert.match(html, /class="carousel slide carousel-overlay"/)
  assert.match(html, /class="carousel-item active position-relative"/)
  assert.match(html, /class="carousel-indicators position-absolute bottom-0 /)
  assert.deepEqual(notes.map((n) => [n.id, n.level]), [['carousel-caption', 'check'], ['carousel-controls-moved', 'check']])
  // Not side by side: left for the reader, with a note.
  assert.ok(ids(s.replace('</button>\n  <button class="carousel-control-next"', '</button><p></p><button class="carousel-control-next"')).includes('carousel-controls'))
})

test('dark tables stay dark', () => {
  eq('<table class="table table-dark table-striped"></table>', '<table class="table table-striped" data-bs-theme="dark"></table>')
  eq('<thead class="table-dark"></thead>', '<thead data-bs-theme="dark"></thead>')
})

test('a caption with its own alignment keeps it', () => {
  assert.doesNotMatch(convert('<div class="carousel-caption text-start"></div>').html, /text-center/)
})

test('the RTL stylesheet gets a note', () => {
  assert.deepEqual(ids('<link rel="stylesheet" href="/css/bootstrap.rtl.min.css">'), ['css-rtl'])
})

test('accordion becomes details and summary', () => {
  const { html } = convert(`<div class="accordion" id="a">
  <div class="accordion-item">
    <h2 class="accordion-header">
      <button class="accordion-button" type="button" data-bs-toggle="collapse" data-bs-target="#one" aria-expanded="true" aria-controls="one">
        Item 1
      </button>
    </h2>
    <div id="one" class="accordion-collapse collapse show" data-bs-parent="#a">
      <div class="accordion-body">Body</div>
    </div>
  </div>
</div>`)
  assert.equal(html.replace(/<svg.*<\/svg>/, '<svg/>'), `<div class="accordion" id="a">
  <details class="accordion-item" name="a" open id="one">
    <summary class="accordion-header">
      Item 1
      <svg/>
    </summary>
    <div class="accordion-body">Body</div>
  </details>
</div>`)
})

test('offcanvas, navbar and its toggler', () => {
  eq('<div class="offcanvas offcanvas-start" tabindex="-1" id="o"><div class="offcanvas-body"></div></div>',
    '<dialog class="drawer drawer-start" id="o"><div class="drawer-body"></div></dialog>')
  const { html } = convert(`<nav class="navbar navbar-expand-lg navbar-dark bg-primary">
  <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#n" aria-expanded="false">x</button>
  <div class="collapse navbar-collapse" id="n">
    <ul class="navbar-nav"></ul>
  </div>
</nav>`)
  assert.equal(html, `<nav class="navbar lg:navbar-expand bg-primary" data-bs-theme="dark">
  <button class="navbar-toggler btn-icon" type="button" data-bs-toggle="drawer" data-bs-target="#n">x</button>
  <dialog class="drawer drawer-end" id="n" aria-label="Menu">
    <div class="drawer-header">
      <button type="button" class="btn-close" data-bs-dismiss="drawer" aria-label="Close"></button>
    </div>
    <div class="drawer-body">
    <ul class="navbar-nav nav"></ul>
    </div>
  </dialog>
</nav>`)
})

test('forms', () => {
  eq('<div class="form-check"><input class="form-check-input" type="radio" id="r"><label class="form-check-label" for="r">x</label></div>',
    '<div class="form-field"><input class="radio" type="radio" id="r"><label for="r">x</label></div>')
  eq('<div class="form-check form-switch"><input class="form-check-input" type="checkbox"></div>',
    '<div class="form-field"><div class="switch"><input type="checkbox" role="switch"></div></div>')
  eq('<input type="range" class="form-range">', '<div class="form-range"><input type="range" class="form-range-input"></div>')
  eq('<select class="form-select form-select-lg"></select>', '<select class="form-control form-control-lg"></select>')
  eq('<input type="checkbox" class="btn-check" id="b"><label class="btn btn-outline-primary" for="b">x</label>',
    '<label class="btn btn-outline theme-primary btn-check"><input type="checkbox" id="b">x</label>')
  eq('<form class="row needs-validation" novalidate>', '<form class="row" novalidate data-bs-validate>')
})

test('template tags survive', () => {
  eq('<a class="btn btn-primary {{ $on ? "active" : "p-3" }}" href="<?= url("a") ?>">', '<a class="btn btn-solid theme-primary {{ $on ? "active" : "p-3" }}" href="<?= url("a") ?>">')
  eq('<% if a > b %><p class="mt-2">\n@if ($x)\n</p>', '<% if a > b %><p class="mt-3">\n@if ($x)\n</p>')
  eq('<Foo {...p} className="mt-2" on={() => a > b} />', '<Foo {...p} className="mt-3" on={() => a > b} />')
  assert.deepEqual(ids('<p class="col-md-{{ n }} p-1">'), ['dynamic'])
  assert.deepEqual(ids('<p className={cx("p-3")}>'), ['dynamic'])
})

test('notes carry the line, and script problems are found', () => {
  const { notes } = convert('<p>\n<script>\nnew bootstrap.Modal(el)\nel.on("shown.bs.modal")\n</script>\n<b class="display-1">')
  assert.deepEqual(notes.map((n) => [n.id, n.line]), [['js-names', 3], ['js-global', 3], ['js-events', 4], ['display', 6]])
  assert.ok(notes.every((n) => n.text && n.level))
  assert.deepEqual(ids('<div class="md:col-6"></div>'), ['already-v6'])
})

test('broken HTML does not throw', () => {
  for (const s of ['<', '<div', '<div class="', '</div></p>', '<div class="modal"><div class="modal-dialog">', '<a <b class="p-3">', '<ul class="dropdown-menu"><li>']) assert.equal(typeof convert(s).html, 'string')
})
