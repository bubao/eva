import { readFileSync } from 'node:fs'
import { program } from 'commander'

import countdown from '../commands/countdown.js'
import dns from '../commands/dns.js'
import download from '../commands/download.js'
import ip from '../commands/ip.js'
import port from '../commands/port.js'
import qrcode from '../commands/qrcode.js'
import qrdecode from '../commands/qrdecode.js'
import text from '../commands/text.js'
import update from '../commands/update.js'
import weather from '../commands/weather.js'
import wifi from '../commands/wifi.js'
import zhuanlan from '../commands/zhuanlan.js'

const COMMANDS = [countdown, dns, download, ip, port, qrcode, qrdecode, text, update, weather, wifi, zhuanlan]

function version () {
  const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'))
  return pkg.version
}

/**
 * 组装 CLI 并解析 argv
 */
export async function run (argv = process.argv) {
  program.name('eva').version(version(), '-v, --version', '输出版本号')
  for (const register of COMMANDS) register(program)
  if (!argv.slice(2).length) program.outputHelp()
  await program.parseAsync(argv)
}
