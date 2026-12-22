import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  base64Decode,
  base64Encode,
  formatTimestamp,
  hashString,
  parseTimestamp,
  uuid as makeUuid
} from '../src/core/text.js'

test('hashString 与算法校验', () => {
  assert.equal(
    hashString('hello'),
    '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824'
  )
  assert.throws(() => hashString('x', 'md4'), /不支持的算法/)
})

test('base64 编解码互逆', () => {
  assert.equal(base64Encode('你好'), '5L2g5aW9')
  assert.equal(base64Decode('5L2g5aW9'), '你好')
})

test('parseTimestamp 秒 / 毫秒 / 日期字符串', () => {
  assert.equal(parseTimestamp('1000000000').getTime(), 1000000000 * 1000)
  assert.equal(parseTimestamp('1700000000000').getTime(), 1700000000000)
  assert.equal(parseTimestamp('2026-01-02T03:04:05Z').getTime(), Date.UTC(2026, 0, 2, 3, 4, 5))
  assert.throws(() => parseTimestamp('not-a-date'), /无法解析时间/)
})

test('formatTimestamp 输出四个字段', () => {
  const date = new Date(Date.UTC(2026, 0, 2, 3, 4, 5))
  const out = formatTimestamp(date)
  assert.match(out, /本地\s+2026-01-02 \d{2}:04:05/)
  assert.match(out, /UTC\s+2026-01-02 03:04:05/)
  assert.match(out, /毫秒\s+1767323045000/)
  assert.match(out, /秒\s+1767323045/)
})

test('uuid 生成指定数量且唯一', () => {
  const ids = makeUuid(3)
  assert.equal(ids.length, 3)
  assert.equal(new Set(ids).size, 3)
  for (const id of ids) assert.match(id, /^[0-9a-f-]{36}$/)
})
