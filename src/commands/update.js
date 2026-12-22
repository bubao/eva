import { promisify } from 'node:util'
import path from 'node:path'
import os from 'node:os'
import { exec as execCallback } from 'node:child_process'
import ora from 'ora'
import Configuration from '../core/config.js'

const exec = promisify(execCallback)

/** shell 安全引用路径：把 ' 转义为 '\'' */
const SQ = String.fromCharCode(39)
const ESCAPED_QUOTE = SQ + '\\' + SQ + SQ
const q = value => SQ + String(value).split(SQ).join(ESCAPED_QUOTE) + SQ

/**
 * 更新 eva：拉取源码 -> 刷新依赖快照 -> 全局重装
 * @param {string} [sourcePath] 显式指定时按该目录重建配置并更新
 */
async function update (sourcePath) {
  const spinner = ora({ text: '开始更新', color: 'cyan' }).start()
  const configuration = Configuration.init()

  const explicit = Boolean(sourcePath)
  const source = await configuration.getAll(
    path.resolve(explicit ? sourcePath : './'),
    explicit
  )
  if (!source?.source) {
    spinner.fail('更新失败，缺少项目路径')
    return
  }

  process.on('SIGINT', () => {
    spinner.fail('User cancel')
    process.exit(0)
  })

  try {
    spinner.start('更新代码')
    await exec(`git -C ${q(source.source)} pull`)

    spinner.succeed('更新代码')
    spinner.start('更新配置')
    if (await configuration.isDiffs()) {
      await configuration.update()
    }
    spinner.succeed('更新配置')

    spinner.start('更新依赖')
    if (os.type() === 'Windows_NT') {
      spinner.stop()
      console.log(`在 ${source.source} 执行 npm i -g .`)
      return
    }
    await exec(`npm i -g ${q(source.source)}`)
    spinner.succeed('更新依赖')
    spinner.succeed('更新成功')
  } catch (error) {
    spinner.fail(error.message || '更新失败')
    process.exitCode = 1
  }
}

export default function register (program) {
  program
    .command('update [path]')
    .alias('u')
    .description('更新 eva（git pull + 全局重装）')
    .action(str => {
      update(str).catch(() => undefined)
    })
}
