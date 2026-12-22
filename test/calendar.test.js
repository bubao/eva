import assert from 'node:assert/strict'
import { test } from 'node:test'
import { nextOccurrence, solarToLunarLabel, startOfDay } from '../src/core/calendar.js'

const today = new Date(2026, 11, 22) // 2026-12-22

test('公历纪念日：返回下一个发生日与剩余天数', () => {
  const result = nextOccurrence({ name: '元旦', calendar: 'solar', year: 2020, month: 1, day: 1 }, today)
  assert.equal(result.date.getFullYear(), 2027)
  assert.equal(result.date.getMonth(), 0)
  assert.equal(result.date.getDate(), 1)
  assert.equal(result.days, 10)
})

test('今天的纪念日 days 为 0', () => {
  const result = nextOccurrence(
    { name: '今天', calendar: 'solar', year: 2026, month: 12, day: 22 },
    today
  )
  assert.equal(result.days, 0)
})

test('农历春节换算为公历且标签正确', () => {
  const result = nextOccurrence({ name: '春节', calendar: 'lunar', year: 2020, month: 1, day: 1 }, today)
  assert.equal(result.lunarLabel, '二〇二七年正月初一')
  assert.equal(solarToLunarLabel(result.date), '二〇二七年正月初一')
})

test('不存在的闰月回退到同名非闰月且不抛错', () => {
  const result = nextOccurrence({ name: '闰月事件', calendar: 'lunar', year: 2026, month: -6, day: 1 }, today)
  assert.ok(result.date >= startOfDay(today))
  assert.ok(Number.isFinite(result.days))
})

test('非法农历日期被吞掉并继续扫描', () => {
  // 农历某年没有该日时，nextLunar 不应抛错（由 tryLunar 捕获）
  const result = nextOccurrence({ name: '异常日期', calendar: 'lunar', year: 2020, month: 2, day: 30 }, today)
  assert.ok(result.date instanceof Date)
})
