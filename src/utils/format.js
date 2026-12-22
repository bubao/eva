import fs from 'node:fs'
import path from 'node:path'
import { URL } from 'node:url'

/**
 * 解析 URL
 * @param {string} url
 */
export const parseURL = url => new URL(url)

/**
 * 从 URL 取默认文件名
 * @param {string} url
 */
export const defaultName = url => path.basename(parseURL(url).pathname)

/**
 * 递归创建目录（替代已废弃的 mkdirp）
 * @param {string} dir 目录绝对路径
 * @param {string} [name] 用于提示的名称
 */
export async function mkdir (dir, name = dir) {
  if (fs.existsSync(dir)) {
    console.log(`⚓  ${name} 文件夹已经存在`)
    return
  }
  await fs.promises.mkdir(dir, { recursive: true })
  console.log(`🤖 创建 ${name} 文件夹成功`)
}

/**
 * 字节数转可读字符串
 * @param {number} limit 字节数
 */
export function byteSize (limit) {
  if (limit === undefined || Number.isNaN(limit)) return ''
  let size
  if (limit < 0.1 * 1024) {
    size = `${limit.toFixed(2)}B`
  } else if (limit < 0.1 * 1024 ** 2) {
    size = `${(limit / 1024).toFixed(2)}KB`
  } else if (limit < 0.1 * 1024 ** 3) {
    size = `${(limit / 1024 ** 2).toFixed(2)}MB`
  } else {
    size = `${(limit / 1024 ** 3).toFixed(2)}GB`
  }
  const index = size.indexOf('.')
  const decimals = index === -1 ? '' : size.slice(index + 1, index + 3)
  if (decimals === '00') {
    return size.slice(0, index) + size.slice(index + 3)
  }
  return size
}

/**
 * 秒数转可读时长
 * @param {number} d 秒
 */
export function time (d) {
  d = parseInt(d, 10)
  if (d < 60) return `${d % 60} 秒`
  if (d < 3600) {
    const s = d % 60
    const m = Math.floor((d - s) / 60)
    return `${pad(m)} 分 ${pad(s)}秒`
  }
  const h = Math.floor(d / 3600)
  const m = Math.floor((d - h * 3600) / 60)
  const s = d - h * 3600 - m * 60
  return `${pad(h)}:${pad(m)}:${pad(s)}`
}

/**
 * 数字左侧补零
 * @param {number} n
 * @param {number} [c=2]
 */
function pad (n, c = 2) {
  return String(n).padStart(c, '0')
}
