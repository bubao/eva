import { Lunar, Solar } from 'lunar-javascript'

const MAX_SCAN_YEARS = 200

export function startOfDay (date = new Date()) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

export function pad2 (n) {
  return String(n).padStart(2, '0')
}

export function dateKey (date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

/**
 * 公历日期转农历标签，如「丙午年正月初一」
 * @param {Date} date
 */
export function solarToLunarLabel (date) {
  const l = Solar.fromDate(startOfDay(date)).getLunar()
  return `${l.getYearInChinese()}年${l.getMonthInChinese()}月${l.getDayInChinese()}`
}

/**
 * 公历纪念日的下一个发生日
 * @param {{year:number, month:number, day:number}} event
 * @param {Date} [from]
 * @returns {{date: Date, count: number}}
 */
export function nextSolar (event, from = new Date()) {
  const start = startOfDay(from)
  let year = start.getFullYear()
  for (let i = 0; i < MAX_SCAN_YEARS; i += 1) {
    const date = new Date(year, event.month - 1, event.day)
    if (Number.isNaN(date.getTime())) {
      throw new Error(`无效的公历日期：${event.year}-${event.month}-${event.day}`)
    }
    if (date >= start) return { date, count: year - event.year }
    year += 1
  }
  throw new Error('计算下一个发生日失败：超过扫描上限')
}

function tryLunar (year, month, day) {
  try {
    const solar = Lunar.fromYmd(year, month, day).getSolar()
    return new Date(solar.getYear(), solar.getMonth() - 1, solar.getDay())
  } catch {
    return null
  }
}

/**
 * 农历纪念日的下一个发生日（自动换算为公历）
 * event.month 为负表示闰月；若该年没有对应闰月，回退到同名非闰月
 * @param {{year:number, month:number, day:number}} event
 * @param {Date} [from]
 * @returns {{date: Date, count: number, label: string}}
 */
export function nextLunar (event, from = new Date()) {
  const start = startOfDay(from)
  const fromLunarYear = Solar.fromDate(start).getLunar().getYear()
  let year = fromLunarYear
  for (let i = 0; i < MAX_SCAN_YEARS; i += 1) {
    let date = null
    if (event.month < 0) {
      date = tryLunar(year, event.month, event.day) ?? tryLunar(year, -event.month, event.day)
    } else {
      date = tryLunar(year, event.month, event.day)
    }
    if (date && startOfDay(date) >= start) {
      return { date, count: year - event.year, label: solarToLunarLabel(date) }
    }
    year += 1
  }
  throw new Error('计算下一个发生日失败：超过扫描上限')
}

/**
 * 解析纪念日事件并计算下一个发生日
 * @param {{name:string, calendar:"solar"|"lunar", year:number, month:number, day:number}} event
 * @param {Date} [from]
 */
export function nextOccurrence (event, from = new Date()) {
  const result = event.calendar === 'lunar' ? nextLunar(event, from) : nextSolar(event, from)
  return {
    name: event.name,
    calendar: event.calendar,
    ...result,
    lunarLabel: solarToLunarLabel(result.date),
    days: Math.round((startOfDay(result.date) - startOfDay(from)) / 86400000)
  }
}
