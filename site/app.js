import { convert } from './src/convert.js'

const $ = (id) => document.getElementById(id)
const EXAMPLE = `<div class="card mb-3 rounded-3">
  <div class="card-body p-4">
    <p class="text-muted d-none d-md-block">Your plan ends on Friday.</p>
    <button class="btn btn-primary" data-bs-toggle="modal" data-bs-target="#renew">Renew</button>
  </div>
</div>

<div class="modal fade" id="renew" tabindex="-1" aria-labelledby="t" aria-hidden="true">
  <div class="modal-dialog modal-lg">
    <div class="modal-content">
      <div class="modal-header">
        <h2 class="modal-title fs-5" id="t">Renew</h2>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
      </div>
      <div class="modal-body bg-light">One year more?</div>
    </div>
  </div>
</div>
`

function run () {
  const { html, notes } = convert($('in').value)
  $('out').value = html
  // The same note on several lines is one entry.
  const groups = new Map()
  for (const n of notes) {
    const key = n.id + (n.detail || '')
    if (!groups.has(key)) groups.set(key, { ...n, lines: new Set() })
    groups.get(key).lines.add(n.line)
  }
  const list = [...groups.values()].sort((a, b) => (a.level === 'todo' ? 0 : 1) - (b.level === 'todo' ? 0 : 1))
  $('summary').textContent = list.length ? 'What is left for you' : 'Nothing left to do by hand'
  $('notes').replaceChildren(...list.map((n) => {
    const li = document.createElement('li')
    li.className = n.level
    const lines = [...n.lines]
    const b = document.createElement('b')
    b.textContent = `${n.level === 'todo' ? 'To do' : 'Check'}, line ${lines.slice(0, 8).join(', ')}${lines.length > 8 ? '…' : ''}: `
    li.append(b, n.text)
    if (n.detail) { const c = document.createElement('code'); c.textContent = n.detail; li.append(' ', c) }
    return li
  }))
}

$('in').value = EXAMPLE
$('in').addEventListener('input', run)
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText($('out').value) } catch { $('out').select(); document.execCommand('copy') }
  $('copy').textContent = 'Copied'
  setTimeout(() => { $('copy').textContent = 'Copy' }, 1500)
}
const rows = [...document.querySelectorAll('#classes tbody tr')]
function filterRows () {
  const q = $('q').value.trim().toLowerCase().replace(/^\./, '')
  for (const r of rows) r.hidden = !r.textContent.toLowerCase().includes(q)
}
$('q').oninput = filterRows
const initialQuery = new URLSearchParams(location.search).get('q')
if (initialQuery) {
  $('q').value = initialQuery
  filterRows()
}
run()
