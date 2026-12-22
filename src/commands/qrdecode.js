import { decodeQR } from '../core/qrdecode.js'

export default function register (program) {
  program
    .command('qrdecode <file>')
    .alias('qd')
    .description('识别图片中的二维码（PNG / JPEG）')
    .action(async file => {
      try {
        console.log(await decodeQR(file))
      } catch (error) {
        program.error(error.message)
      }
    })
}
