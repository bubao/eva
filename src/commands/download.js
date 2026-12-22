import path from 'node:path'
import fs from 'node:fs/promises'
import Downloader from '../core/downloader.js'
import ProgressBar from '../core/progress.js'
import { defaultName } from '../utils/format.js'

/**
 * 下载命令：支持断点续传与进度条
 */
export default function register (program) {
  program
    .command('download [url]')
    .alias('d')
    .description('🔄 下载器（支持断点续传）')
    .option('-o, --out <path>', '输出目录')
    .option('-l, --length <length>', '进度条长度', '50')
    .option('-n, --name <name>', '保存文件名')
    .option('--hiden', '完成后隐藏进度条')
    .action(async (url, options) => {
      if (!url) {
        program.error('请指定下载 URL，例如：eva d https://example.com/a.zip')
        return
      }
      const out = options.out || process.cwd()
      const name = options.name || defaultName(url)
      const length = Number.parseInt(options.length, 10) || 50

      let resumed = false
      try {
        resumed = (await fs.stat(path.resolve(out, name))).isFile()
      } catch {
        resumed = false
      }

      const pb = ProgressBar.init({ description: name, bar_length: length })
      const result = await new Downloader().download({
        url,
        out,
        name,
        hiden: options.hiden,
        onProgress: progress => pb.render(progress)
      })

      if (!options.hiden) {
        console.log(
          `✅ ${name} ${resumed ? '续传' : '下载'}完成（${result.size} 字节）-> ${path.resolve(out, name)}`
        )
      }
    })
}
