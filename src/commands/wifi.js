import chalk from 'chalk'
import inquirer from 'inquirer'
import QRCode from 'qrcode'
import { currentWifi, wifiPassword } from '../core/network.js'

/** 转义 WiFi 二维码协议中的保留字符 */
const escape = value => {
  const needsEscape = ['"', ';', ',', ':', '\\']
  let escaped = ''
  for (const char of value) {
    escaped += needsEscape.includes(char) ? `\\${char}` : char
  }
  return escaped
}

/**
 * 生成 WiFi 连接二维码
 */
export default function register (program) {
  program
    .command('qwifi')
    .alias('qw')
    .description('生成 WiFi 连接二维码（--current 读取当前网络）')
    .option('-c, --current', '自动读取当前连接的 WiFi（macOS 尝试钥匙串密码）')
    .action(async (options) => {
      let autoSsid = ''
      let autoPassword = ''

      if (options.current) {
        const current = await currentWifi()
        if (!current) {
          program.error('未检测到已连接的 Wi-Fi')
          return
        }
        autoSsid = current.ssid
        console.log(chalk.dim(`当前网络：${autoSsid}`))
        autoPassword = await wifiPassword(autoSsid)
        if (!autoPassword) {
          console.log(chalk.yellow('未能读取密码（可能需系统授权），请手动输入'))
        }
      }

      const answers = await inquirer.prompt([
        {
          type: 'input',
          name: 'ssid',
          message: 'Input your wifi name:',
          default: autoSsid,
          when: () => !autoSsid
        },
        { type: 'confirm', name: 'hide', message: 'Is it a hidden wifi?', default: false },
        {
          type: 'password',
          name: 'password',
          message: 'Input your password:',
          mask: true,
          when: () => !autoPassword
        },
        {
          type: 'rawlist',
          name: 'wifi_type',
          message: 'Which type of wifi?',
          choices: ['WPA', 'WEP'],
          when: values => Boolean(autoPassword || values.password)
        }
      ])

      const ssid = autoSsid || answers.ssid
      const password = autoPassword || answers.password
      const { hide, wifi_type: wifiType } = answers
      const payload =
        `WIFI:T:${wifiType || 'nopass'}` +
        `${password ? `;P:${escape(password)}` : ''}` +
        `;S:${escape(ssid)}${hide ? ';H:true' : ''};`

      QRCode.toString(payload, { type: 'terminal', small: true }, (err, code) => {
        if (err) {
          program.error(`Generate wifi qrcode error: ${err.message}`)
          return
        }
        console.log(code)
      })
    })
}
