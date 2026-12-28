import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { emailHtml } from './email-html.ts'

void test('the address and its link sit between the Cloudflare off markers', () => {
  assert.equal(
    emailHtml('a@example.com', { className: 'x [&>b]:y' }),
    '<!--email_off--><a href="mailto:a@example.com" class="x [&amp;&gt;b]:y">a@example.com</a><!--/email_off-->',
  )
  assert.equal(emailHtml('a@example.com'), '<!--email_off-->a@example.com<!--/email_off-->')
})

void test('every email address in the page code goes through EmailAddress or MailLink', () => {
  const src = path.join(import.meta.dirname, '..')
  const bad: string[] = []
  for (const file of readdirSync(src, { recursive: true, encoding: 'utf8' })) {
    if (!file.endsWith('.tsx')) continue
    readFileSync(path.join(src, file), 'utf8')
      .split('\n')
      .forEach((line, i) => {
        const raw = /mailto:|[\w.+-]+@[\w-]+\.(app|com|org|net|ca)\b/.test(line)
        if (raw && !/address="/.test(line)) bad.push(`${file}:${String(i + 1)}`)
      })
  }
  assert.deepEqual(bad, [])
})
