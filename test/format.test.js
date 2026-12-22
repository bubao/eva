import assert from 'node:assert/strict'
import { test } from 'node:test'
import { byteSize, defaultName, parseURL, time } from '../src/utils/format.js'

test('byteSize 阈值与修剪', () => {
  assert.equal(byteSize(1024), '1KB')
  assert.equal(byteSize(1024 ** 2), '1MB')
  assert.equal(byteSize(1024 ** 3), '1GB')
  assert.equal(byteSize(undefined), '')
})

test('defaultName 取 pathname 末段', () => {
  assert.equal(defaultName('https://example.com/a/b.zip'), 'b.zip')
  assert.equal(defaultName('https://example.com/'), '')
})

test('parseURL 解析', () => {
  assert.equal(parseURL('https://example.com/x').hostname, 'example.com')
})

test('time 格式化', () => {
  assert.equal(time(5), '5 秒')
  assert.equal(time(65), '01 分 05秒')
  assert.equal(time(3661), '01:01:01')
})
