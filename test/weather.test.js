import assert from 'node:assert/strict'
import { test } from 'node:test'
import { describeWeatherCode, locateByIP } from '../src/core/weather.js'

test('WMO 天气码中文映射', () => {
  assert.equal(describeWeatherCode(0), '晴')
  assert.equal(describeWeatherCode(2), '局部多云')
  assert.equal(describeWeatherCode(61), '雨')
  assert.equal(describeWeatherCode(71), '雪')
  assert.equal(describeWeatherCode(80), '阵雨')
  assert.equal(describeWeatherCode(95), '雷暴')
  assert.equal(describeWeatherCode(96), '雷暴伴冰雹')
  assert.match(describeWeatherCode(200), /未知\(200\)/)
})

test('locateByIP 主源成功直接返回', async () => {
  const location = await locateByIP(async url => {
    assert.ok(url.includes('ip-api.com'))
    return { status: 'success', city: 'Beijing', country: 'China', lat: 39.9, lon: 116.4 }
  })
  assert.deepEqual(location, {
    name: 'Beijing',
    country: 'China',
    admin: '',
    latitude: 39.9,
    longitude: 116.4
  })
})

test('locateByIP 主源失败后走兜底', async () => {
  let calls = 0
  const location = await locateByIP(async url => {
    calls += 1
    if (calls === 1) throw new Error('boom')
    assert.ok(url.includes('ipwho.is'))
    return { success: true, city: 'Shanghai', country: '中国', latitude: 31.2, longitude: 121.5 }
  })
  assert.equal(calls, 2)
  assert.equal(location.name, 'Shanghai')
  assert.equal(location.longitude, 121.5)
})

test('locateByIP 全部失败时抛出错误', async () => {
  await assert.rejects(
    () => locateByIP(async () => { throw new Error('offline') }),
    /offline/
  )
})
