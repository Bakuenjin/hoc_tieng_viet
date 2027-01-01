import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

test('an iPhone never offers contact details in a field', () => {
  const files = readdirSync('src/ui', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.tsx'))
  const fields = files.flatMap((f) => [...readFileSync(`src/ui/${f}`, 'utf8').matchAll(/<(?:input|textarea)\b[\s\S]*?\/>/g)].map(([tag]) => ({ f, tag })).filter(({ tag }) => !tag.includes('type="file"')))
  assert.ok(fields.length >= 5, 'the fields are found')
  for (const { f, tag } of fields) {
    assert.ok(tag.includes('{...NO_AUTOFILL}'), `${f}: a field without NO_AUTOFILL`)
    assert.ok(!/\b(name|autoComplete)=/.test(tag), `${f}: sets a name of its own`)
  }
})
