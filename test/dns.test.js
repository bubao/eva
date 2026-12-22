import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DNS_TYPES, parseTypes } from '../src/core/dnsresolve.js'

test('parseTypes 默认全部类型', () => {
  assert.deepEqual(parseTypes(), DNS_TYPES)
})

test('parseTypes 归一化大小写与空白并去重', () => {
  assert.deepEqual(parseTypes(' mx , a ,TXT'), ['MX', 'A', 'TXT'])
})

test('parseTypes 拒绝未知类型', () => {
  assert.throws(() => parseTypes('BOGUS'), /不支持的记录类型/)
})
