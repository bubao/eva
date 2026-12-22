import QRCode from 'qrcode'
import chalk from 'chalk'

/**
 * 生成终端二维码
 */
export default function register (program) {
  program
    .command('qrcode <str>')
    .alias('q')
    .description('生成终端二维码')
    .action(str => {
      QRCode.toString(str, { type: 'terminal', small: true }, (err, code) => {
        if (err) {
          program.error(`Generate qrcode error: ${chalk.red(err.message)}`)
          return
        }
        console.log(code)
      })
    })
}
