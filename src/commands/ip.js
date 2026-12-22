import chalk from 'chalk'
import { privateIPs, publicIP } from '../core/network.js'

function showPrivate () {
  const rows = privateIPs()
  if (!rows.length) {
    console.log(chalk.yellow('未找到本机 IPv4 / IPv6 地址'))
    return
  }
  for (const row of rows) {
    console.log(`${row.family.padEnd(5)} ${row.name.padEnd(12)} ${chalk.cyan(row.address)}`)
  }
}

async function showPublic () {
  const spinnerText = '正在获取公网 IP'
  console.log(spinnerText)
  try {
    const ip = await publicIP()
    console.log(`公网 ${chalk.cyan(ip)}`)
  } catch (error) {
    console.log(chalk.red(error.message))
  }
}

async function run (mode) {
  if (mode === 'private') {
    showPrivate()
    return
  }
  if (mode === 'public') {
    await showPublic()
    return
  }
  showPrivate()
  await showPublic()
}

export default function register (program) {
  program
    .command('ip [mode]')
    .alias('ifconfig')
    .description('查看本机 / 公网 IP（可选 private | public）')
    .action(str => {
      const mode = str || 'all'
      if (!['private', 'public', 'all'].includes(mode)) {
        program.error(`未知模式：${mode}（可选 private / public）`)
        return
      }
      run(mode).catch(() => undefined)
    })
}
