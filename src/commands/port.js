import chalk from 'chalk'
import { findFreePort, isPortFree, portListeners } from '../core/network.js'

const MAX_PORT = 65535

function parsePort (value) {
  const port = Number(value)
  if (!Number.isInteger(port) || port < 1 || port > MAX_PORT) {
    throw new Error(`无效端口：${value}（应为 1-${MAX_PORT}）`)
  }
  return port
}

export default function register (program) {
  async function showStatus (port, kill) {
    const listeners = await portListeners(port)
    if (!listeners.length) {
      const free = await isPortFree(port)
      console.log(free ? chalk.green(`端口 ${port} 空闲`) : chalk.yellow(`端口 ${port} 无 lsof 记录但不可用`))
      return
    }

    for (const row of listeners) {
      console.log(`${chalk.cyan(row.name)}  PID ${row.pid}  用户 ${row.user}  命令 ${row.command}`)
    }

    if (!kill) {
      console.log(chalk.dim('使用 --kill 结束上述进程'))
      return
    }

    for (const row of listeners) {
      try {
        process.kill(row.pid, 'SIGTERM')
        console.log(chalk.green(`已结束 PID ${row.pid}`))
      } catch (error) {
        console.log(chalk.red(`结束 PID ${row.pid} 失败：${error.message}`))
      }
    }
  }

  async function run ({ port, free, kill }) {
    if (free !== undefined) {
      const total = typeof free === 'number' ? free : 1
      if (!Number.isInteger(total) || total < 1 || total > 1000) {
        program.error('--free 的数量需要是 1-1000 的整数')
        return
      }
      for (let index = 0; index < total; index += 1) {
        console.log(await findFreePort())
      }
      return
    }
    if (port === undefined) {
      program.error('需要指定端口，或使用 --free 查找空闲端口')
      return
    }
    await showStatus(parsePort(port), kill)
  }

  program
    .command('port [port]')
    .option('-f, --free [count]', '查找系统分配的空闲端口', value => Number(value))
    .option('-k, --kill', '结束占用该端口的监听进程')
    .description('查询端口占用情况 / 查找空闲端口')
    .action((str, options) => {
      run({ port: str, free: options.free, kill: options.kill }).catch(error => {
        if (error?.message) {
          console.error(chalk.red(error.message))
          process.exitCode = 1
        }
      })
    })
}
