import fs from 'node:fs/promises'
import {
  base64Decode,
  base64Encode,
  formatTimestamp,
  hashBuffer,
  hashFile,
  hashString,
  parseTimestamp,
  uuid as makeUuid
} from '../core/text.js'

function readStdin () {
  return new Promise((resolve, reject) => {
    const chunks = []
    process.stdin.on('data', chunk => chunks.push(chunk))
    process.stdin.on('end', () => resolve(Buffer.concat(chunks)))
    process.stdin.on('error', reject)
  })
}

/** 读取参数：undefined / '-' 走 stdin，-f/--file 读文件，否则按字符串 */
async function readInput (value, options = {}) {
  if (options.file && value !== undefined && value !== '-') {
    return fs.readFile(value, 'utf8')
  }
  if (value === undefined || value === '-') {
    const buffer = await readStdin()
    return options.buffer ? buffer : buffer.toString('utf8')
  }
  return String(value)
}

export default function register (program) {
  const text = program
    .command('text')
    .alias('t')
    .description('文本与编码工具（哈希 / Base64 / 时间戳 / UUID / JSON）')
    .action(() => {
      text.outputHelp()
    })

  text
    .command('hash [target]')
    .description('计算哈希（默认 sha256，无参数或 - 读 stdin）')
    .option('-f, --file', '把 target 当文件名')
    .option('-a, --algo <algo>', 'md5 | sha1 | sha256 | sha512', 'sha256')
    .action(async (target, options) => {
      try {
        if (options.file && target && target !== '-') {
          console.log(await hashFile(target, options.algo))
          return
        }
        if (target && target !== '-' && !options.file) {
          console.log(hashString(target, options.algo))
          return
        }
        const buffer = await readInput(undefined, { buffer: true })
        console.log(hashBuffer(buffer, options.algo))
      } catch (error) {
        program.error(error.message)
      }
    })

  const b64 = text
    .command('b64 <mode> [value]')
    .description('Base64 编解码（mode: encode | decode）')
    .option('-f, --file', '把 value 当文件名')
  b64.action(async (mode, value, options) => {
    try {
      if (!['encode', 'decode'].includes(mode)) throw new Error('mode 只能是 encode 或 decode')
      const input = await readInput(value, options)
      console.log(mode === 'encode' ? base64Encode(input) : base64Decode(input.trim()))
    } catch (error) {
      program.error(error.message)
    }
  })

  text
    .command('ts [value]')
    .description('时间戳与日期互转（纯数字自动判断秒/毫秒）')
    .option('--s', '只输出秒')
    .option('--ms', '只输出毫秒')
    .action((value, options) => {
      try {
        const date = parseTimestamp(value)
        if (options.s) console.log(Math.floor(date.getTime() / 1000))
        else if (options.ms) console.log(date.getTime())
        else console.log(formatTimestamp(date))
      } catch (error) {
        program.error(error.message)
      }
    })

  text
    .command('uuid [count]')
    .description('生成随机 UUID（v4）')
    .action(count => {
      const n = Number.parseInt(count ?? '1', 10)
      if (!Number.isInteger(n) || n < 1 || n > 100) {
        program.error('count 需要是 1-100 的整数')
        return
      }
      for (const id of makeUuid(n)) console.log(id)
    })

  text
    .command('json [input]')
    .description('JSON 格式化（无参数或 - 读 stdin）')
    .option('--minify', '压缩输出')
    .action(async (input, options) => {
      try {
        const raw = await readInput(input)
        const data = JSON.parse(raw)
        console.log(options.minify ? JSON.stringify(data) : JSON.stringify(data, null, 2))
      } catch (error) {
        program.error(`JSON 解析失败：${error.message}`)
      }
    })
}
