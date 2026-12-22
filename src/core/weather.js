import fs from 'node:fs'
import path from 'node:path'
import { STORE_ROOT } from './store.js'

const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search'
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast'
const TIMEOUT = 8000

/** IP 定位结果缓存 24 小时，避免每次查询都打外部服务 */
const LOCATION_CACHE = path.join(STORE_ROOT, 'location.json')
const CACHE_TTL = 24 * 60 * 60 * 1000

function readCachedLocation (file) {
  try {
    const data = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (Date.now() - data.savedAt < CACHE_TTL) {
      return {
        name: data.name,
        country: data.country ?? '',
        admin: data.admin ?? '',
        latitude: data.latitude,
        longitude: data.longitude
      }
    }
  } catch { /* 缓存不存在或损坏，视为未命中 */ }
  return null
}

function writeCachedLocation (file, location) {
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true })
    const tmp = `${file}.tmp`
    fs.writeFileSync(tmp, `${JSON.stringify({ ...location, savedAt: Date.now() }, null, '\t')}\n`)
    fs.renameSync(tmp, file)
  } catch { /* 缓存写失败不影响主流程 */ }
}

/** WMO 天气码 → 中文描述 */
export function describeWeatherCode (code) {
  if (code === 0) return '晴'
  if (code === 1) return '大致晴朗'
  if (code === 2) return '局部多云'
  if (code === 3) return '阴'
  if (code === 45 || code === 48) return '雾'
  if ([51, 53, 55].includes(code)) return '毛毛雨'
  if (code === 56 || code === 57) return '冻毛毛雨'
  if ([61, 63, 65].includes(code)) return '雨'
  if (code === 66 || code === 67) return '冻雨'
  if ([71, 73, 75].includes(code)) return '雪'
  if (code === 77) return '雪粒'
  if ([80, 81, 82].includes(code)) return '阵雨'
  if (code === 85 || code === 86) return '阵雪'
  if (code === 95) return '雷暴'
  if (code === 96 || code === 99) return '雷暴伴冰雹'
  return `未知(${code})`
}

async function fetchJSON (url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT) })
  if (!res.ok) throw new Error(`请求失败：HTTP ${res.status}`)
  return res.json()
}

/** IP 地理服务：主源 + 兜底，返回与 geocode 相同结构 */
const IP_SERVICES = [
  {
    url: 'http://ip-api.com/json/?fields=status,message,city,country,lat,lon',
    parse: data => {
      if (data.status !== 'success') throw new Error(data.message || 'IP 定位失败')
      return {
        name: data.city,
        country: data.country ?? '',
        admin: '',
        latitude: data.lat,
        longitude: data.lon
      }
    }
  },
  {
    url: 'https://ipwho.is/',
    parse: data => {
      if (!data.success) throw new Error(data.message || 'IP 定位失败')
      return {
        name: data.city,
        country: data.country ?? '',
        admin: '',
        latitude: data.latitude,
        longitude: data.longitude
      }
    }
  }
]

/**
 * 按当前公网 IP 自动定位（结果缓存 24 小时）
 * @param {(url:string)=>Promise<object>} [fetcher] 便于测试注入
 * @param {string} [cacheFile] 缓存文件路径，默认 ~/.eva/location.json
 */
export async function locateByIP (fetcher = fetchJSON, cacheFile = LOCATION_CACHE) {
  const cached = readCachedLocation(cacheFile)
  if (cached) return cached

  let lastError
  for (const service of IP_SERVICES) {
    try {
      const location = service.parse(await fetcher(service.url))
      writeCachedLocation(cacheFile, location)
      return location
    } catch (error) {
      lastError = error
    }
  }
  throw lastError ?? new Error('IP 定位失败')
}

/**
 * 城市名 → 经纬度
 * @param {string} city
 */
export async function geocode (city) {
  const url = `${GEOCODING_URL}?name=${encodeURIComponent(city)}&count=1&language=zh&format=json`
  const data = await fetchJSON(url)
  const first = data.results?.[0]
  if (!first) throw new Error(`找不到城市：${city}`)
  return {
    name: first.name,
    country: first.country ?? '',
    admin: first.admin1 ?? '',
    latitude: first.latitude,
    longitude: first.longitude
  }
}

/**
 * 拉取当前天气与未来预报
 * @param {{latitude:number, longitude:number, days?:number}} location
 */
export async function forecast ({ latitude, longitude, days = 3 }) {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current: 'temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m,precipitation',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum',
    timezone: 'auto',
    forecast_days: String(Math.min(Math.max(days + 1, 1), 16))
  })
  return fetchJSON(`${FORECAST_URL}?${params}`)
}
