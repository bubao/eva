import crypto from 'node:crypto'
import fs from 'node:fs'

const HASH_ALGOS = new Set(['md5', 'sha1', 'sha256', 'sha512'])

export function assertAlgo (algo = 'sha256') {
  if (!HASH_ALGOS.has(algo)) throw new Error(`不支持的算法：${algo}（可选 md5/sha1/sha256/sha512）`)
  return algo
}

/** 流式计算文件哈希 */
export function hashFile (file, algo = 'sha256') {
  assertAlgo(algo)
  return new Promise((resolve, reject) => {
    const hash = crypto.createHash(algo)
    fs.createReadStream(file)
      .on('data', chunk => hash.update(chunk))
      .on('end', () => resolve(hash.digest('hex')))
      .on('error', reject)
  })
}

/** 计算字符串哈希 */
export function hashString (value, algo = 'sha256') {
  return hashBuffer(Buffer.from(value, 'utf8'), algo)
}

/** 计算二进制缓冲区哈希（stdin 用） */
export function hashBuffer (buffer, algo = 'sha256') {
  return crypto.createHash(assertAlgo(algo)).update(buffer).digest('hex')
}

export function base64Encode (value) {
  return Buffer.from(value, 'utf8').toString('base64')
}

export function base64Decode (value) {
  return Buffer.from(value, 'base64').toString('utf8')
}

/**
 * 时间戳与日期互转
 * - 空参数：当前时间
 * - 纯数字：>=13 位视为毫秒，否则秒
 * - 其它：交给 Date 解析
 */
export function parseTimestamp (value) {
  if (value === undefined || value === '') return new Date()
  const text = String(value).trim()
  if (/^\d+$/.test(text)) {
    const n = Number(text)
    return new Date(text.length >= 13 ? n : n * 1000)
  }
  const date = new Date(text)
  if (Number.isNaN(date.getTime())) throw new Error(`无法解析时间：${value}`)
  return date
}

export function formatTimestamp (date) {
  const pad = n => String(n).padStart(2, '0')
  const local =
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  return [
    `本地   ${local}`,
    `UTC    ${date.toISOString().replace('T', ' ').replace(/\.\d+Z$/, '')}`,
    `毫秒   ${date.getTime()}`,
    `秒     ${Math.floor(date.getTime() / 1000)}`
  ].join('\n')
}

export function uuid (count = 1) {
  return Array.from({ length: count }, () => crypto.randomUUID())
}
