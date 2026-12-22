import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const STORE_ROOT = path.join(os.homedir(), '.eva')

/**
 * 读取 ~/.eva/<name>（JSON），不存在或损坏时返回 fallback
 * @param {string} name
 * @param {*} [fallback]
 */
export function readStore (name, fallback = null) {
  try {
    return JSON.parse(fs.readFileSync(path.join(STORE_ROOT, name), 'utf8'))
  } catch {
    return fallback
  }
}

/**
 * 原子写入 ~/.eva/<name>
 * @param {string} name
 * @param {*} data
 */
export function writeStore (name, data) {
  fs.mkdirSync(STORE_ROOT, { recursive: true })
  const file = path.join(STORE_ROOT, name)
  const tmp = `${file}.tmp`
  fs.writeFileSync(tmp, `${JSON.stringify(data, null, '\t')}\n`)
  fs.renameSync(tmp, file)
}
