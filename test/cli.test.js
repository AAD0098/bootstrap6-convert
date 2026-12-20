import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const cli = fileURLToPath(new URL('../bin/cli.js', import.meta.url))
const run = (...args) => spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' })

test('JSON reports the entire folder and respects preview and write safeguards', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'convert-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const changed = path.join(dir, 'change me.html')
  const plain = path.join(dir, 'plain.html')
  const mixed = path.join(dir, 'mixed.html')
  const source = '<div class="p-3"></div>'
  const protectedSource = '<div class="md:col-6 p-3"></div>'
  fs.writeFileSync(changed, source)
  fs.writeFileSync(plain, '<p>Hello</p>')
  fs.writeFileSync(mixed, protectedSource)
  fs.writeFileSync(path.join(dir, 'ignored.txt'), source)

  const preview = run(dir, '--format', 'json')
  assert.equal(preview.status, 0, preview.stderr)
  const report = JSON.parse(preview.stdout)
  assert.equal(report.write, false)
  assert.equal(report.total, 3)
  assert.equal(report.files.length, 3)
  assert.deepEqual(report.files.find(f => f.path === plain), { path: plain, changed: false, notes: [] })
  assert.equal(report.files.find(f => f.path === changed).changed, true)
  assert.equal(fs.readFileSync(changed, 'utf8'), source)

  const saved = run('--write', '--format', 'json', dir)
  assert.equal(saved.status, 0, saved.stderr)
  const result = JSON.parse(saved.stdout)
  assert.equal(result.write, true)
  assert.equal(result.changed, 1)
  const refused = result.files.find(f => f.path === mixed)
  assert.equal(refused.changed, false)
  assert.ok(refused.notes.some(n => n.id === 'already-v6' && n.line === 1))
  assert.equal(fs.readFileSync(mixed, 'utf8'), protectedSource)
  assert.equal(fs.readFileSync(changed, 'utf8'), '<div class="p-5"></div>')
  assert.match(run(plain).stdout, /^1 files, 0 would change\r?\n$/)
})

test('missing or unsupported formats fail without writing to stdout', () => {
  for (const args of [[], ['xml']]) {
    const result = run(cli, '--format', ...args)
    assert.equal(result.status, 2)
    assert.equal(result.stdout, '')
    assert.match(result.stderr, /--format expects json/)
  }
})
