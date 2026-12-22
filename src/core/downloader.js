import fs from 'node:fs'
import path from 'node:path'

const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'

/**
 * 基于 fetch + Range 的断点下载器。
 * 首次下载全量写入；目标文件已存在时带 Range 续传，服务端忽略 Range 则回退为覆盖重下。
 */
export default class Downloader {
  /**
   * @param {{url: string, out?: string, name: string, hiden?: boolean, onProgress?: Function}} opts
   */
  async download ({ url, out = './', name, hiden, onProgress }) {
    const dir = path.resolve(out)
    await fs.promises.mkdir(dir, { recursive: true })
    const file = path.join(dir, name)

    let offset = 0
    try {
      const stat = await fs.promises.stat(file)
      if (stat.isFile()) offset = stat.size
    } catch {
      offset = 0
    }

    const headers = { 'User-Agent': USER_AGENT, Accept: '*/*' }
    if (offset > 0) headers.Range = `bytes=${offset}-`

    const res = await fetch(url, { headers, redirect: 'follow' })
    if (res.status === 416 && offset > 0) {
      // 已完整下载过
      onProgress?.({ completed: offset, total: offset, hiden, type: false })
      return { file, size: offset, resumed: true, complete: true }
    }
    if (!res.ok && res.status !== 206) {
      throw new Error(`下载失败：HTTP ${res.status} ${res.statusText}`)
    }

    const resumed = offset > 0 && res.status === 206
    const contentLength = Number(res.headers.get('content-length') || 0)
    const total = resumed ? offset + contentLength : contentLength

    if (!res.body) {
      throw new Error('下载失败：响应没有内容')
    }

    const start = Date.now()
    const startBytes = resumed ? offset : 0
    let received = startBytes
    const emit = () =>
      onProgress?.({
        completed: received,
        total,
        speed: received - startBytes ? (received - startBytes) / ((Date.now() - start) / 1000) : undefined,
        time: { start },
        hiden,
        type: false
      })

    emit()
    const writer = fs.createWriteStream(file, { flags: resumed ? 'a' : 'w' })
    const reader = res.body.getReader()
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      received += value.byteLength
      if (!writer.write(value)) {
        await new Promise(resolve => writer.once('drain', resolve))
      }
      emit()
    }
    await new Promise((resolve, reject) => {
      writer.end(err => (err ? reject(err) : resolve()))
    })

    return { file, size: received, resumed, complete: total === 0 || received >= total }
  }
}
