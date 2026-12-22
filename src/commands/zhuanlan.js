import Zhuanlan from 'zhihu-zhuanlan'
import figlet from 'figlet'
import path from 'node:path'
import fs from 'node:fs'
import stream from 'node:stream'
import ProgressBar from '../core/progress.js'
import { mkdir } from '../utils/format.js'

/** 把内容写入 `<path>.<format>` */
function writeFile (filePath, data, format, cb = () => undefined) {
  const source = new stream.Readable()
  source._read = () => undefined
  source.push(data)
  source.push(null)
  source.pipe(fs.createWriteStream(`${filePath}.${format}`)).on('close', cb)
}

/**
 * 知乎专栏抓取
 * @param {string} postID 专栏 ID
 * @param {string} localPath 输出目录
 * @param {string} format md | json
 */
async function Post (postID, localPath, format = 'md') {
  await new Promise(resolve => {
    figlet.text(
      postID,
      { font: 'Ghost', horizontalLayout: 'default', verticalLayout: 'default' },
      err => {
        if (!err) resolve()
      }
    )
  })

  const zhuanlan = Zhuanlan.init({ columnsID: postID })
  let title
  let columnUrl
  let total = 0

  zhuanlan.once('info', data => {
    title = data.title
    console.log(path.resolve(localPath, title), title)
    columnUrl = `> 专栏 URL: [${title}](https://www.zhihu.com/column/${postID})\n\n`
    mkdir(path.resolve(localPath, title), title)
  })

  const pb = ProgressBar.init()
  let writeCount = 0
  zhuanlan.on('batch_data', element => {
    total = element.articles_count ?? total
    for (const { filenameTime, header, content, copyRight, json } of element.data) {
      writeFile(
        path.join(localPath, title, filenameTime),
        header + columnUrl + content + copyRight,
        'md',
        () => {
          writeCount++
          pb.render({ completed: writeCount, total, hiden: false, type: true })
        }
      )
      if (format === 'json') {
        writeFile(path.join(localPath, title, filenameTime), JSON.stringify(json), 'json')
      }
    }
  })

  await zhuanlan.getAll(postID)
}

export default function register (program) {
  program
    .command('zhuanlan [zhuanlanId]')
    .alias('z')
    .description('🔄 知乎专栏爬虫')
    .option('-o, --out <path>', '输出目录')
    .option('-f, --format <format>', '输出格式 md | json', 'md')
    .action((zhuanlanId, options) => {
      if (!zhuanlanId) {
        program.error('请指定专栏 ID，例如：eva z leanreact')
        return
      }
      const runpath = options.out || process.cwd()
      console.log(`🐛   知乎专栏爬取 ${zhuanlanId} 到 ${runpath} 文件夹`)
      Post(zhuanlanId, runpath, options.format).catch(err => {
        console.error(err)
        process.exitCode = 1
      })
    })
}
