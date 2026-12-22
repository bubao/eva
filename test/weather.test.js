import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { describeWeatherCode, locateByIP } from '../src/core/weather.js'

/** 创建临时缓存文件，返回路径与清理函数 */
function tempCache () {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'eva-loc-'))
  return {
    file: path.join(dir, 'location.json'),
    clean: () => fs.rmSync(dir, { recursive: true, force: true })
  }
}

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

test('locateByIP 主源成功直接返回并写入缓存', async () => {
  const { file, clean } = tempCache()
  try {
    const location = await locateByIP(async url => {
      assert.ok(url.includes('ip-api.com'))
      return { status: 'success', city: 'Beijing', country: 'China', lat: 39.9, lon: 116.4 }
    }, file)
    assert.deepEqual(location, {
      name: 'Beijing',
      country: 'China',
      admin: '',
      latitude: 39.9,
      longitude: 116.4
    })
    assert.ok(fs.existsSync(file))
  } finally {
    clean()
  }
})

test('locateByIP 24 小时内命中缓存不再请求', async () => {
  const { file, clean } = tempCache()
  try {
    let calls = 0
    const fetcher = async () => {
      calls += 1
      return { status: 'success', city: 'Beijing', country: 'China', lat: 39.9, lon: 116.4 }
    }
    await locateByIP(fetcher, file)
    const second = await locateByIP(fetcher, file)
    assert.equal(calls, 1)
    assert.equal(second.name, 'Beijing')
    assert.deepEqual(Object.keys(second).sort(), ['admin', 'country', 'latitude', 'longitude', 'name'])
  } finally {
    clean()
  }
})

test('locateByIP 缓存过期后重新获取', async () => {
  const { file, clean } = tempCache()
  try {
    fs.writeFileSync(file, JSON.stringify({
      name: 'Old Town',
      country: '',
      admin: '',
      latitude: 1,
      longitude: 2,
      savedAt: Date.now() - 24 * 60 * 60 * 1000 - 1000
    }))
    let calls = 0
    const location = await locateByIP(async () => {
      calls += 1
      return { status: 'success', city: 'New Town', country: 'China', lat: 3, lon: 4 }
    }, file)
    assert.equal(calls, 1)
    assert.equal(location.name, 'New Town')
  } finally {
    clean()
  }
})

test('locateByIP 主源失败后走兜底', async () => {
  const { file, clean } = tempCache()
  try {
    let calls = 0
    const location = await locateByIP(async url => {
      calls += 1
      if (calls === 1) throw new Error('boom')
      assert.ok(url.includes('ipwho.is'))
      return { success: true, city: 'Shanghai', country: '中国', latitude: 31.2, longitude: 121.5 }
    }, file)
    assert.equal(calls, 2)
    assert.equal(location.name, 'Shanghai')
    assert.equal(location.longitude, 121.5)
  } finally {
    clean()
  }
})

test('locateByIP 全部失败时抛出错误', async () => {
  const { file, clean } = tempCache()
  try {
    await assert.rejects(
      () => locateByIP(async () => { throw new Error('offline') }, file),
      /offline/
    )
  } finally {
    clean()
  }
})
