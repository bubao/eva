import fs from 'node:fs/promises'
import jpeg from 'jpeg-js'
import jsQR from 'jsqr'
import { PNG } from 'pngjs'

/** 读取图片为 RGBA 像素（仅支持 PNG / JPEG） */
async function readImage (file) {
  const buffer = await fs.readFile(file)
  if (buffer.length >= 8 && buffer.readUInt32BE(0) === 0x89504e47) {
    const png = PNG.sync.read(buffer)
    return { data: new Uint8ClampedArray(png.data.buffer, png.data.byteOffset, png.width * png.height * 4), width: png.width, height: png.height }
  }
  if (buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xd8) {
    const jpg = jpeg.decode(buffer, { useTArray: true })
    return {
      data: new Uint8ClampedArray(jpg.data.buffer, jpg.data.byteOffset, jpg.width * jpg.height * 4),
      width: jpg.width,
      height: jpg.height
    }
  }
  throw new Error('仅支持 PNG / JPEG 图片')
}

/**
 * 识别图片中的二维码
 * @param {string} file
 * @returns {Promise<string>} 解码文本
 */
export async function decodeQR (file) {
  const image = await readImage(file)
  const result = jsQR(image.data, image.width, image.height)
  if (!result) throw new Error('未识别到二维码')
  return result.data
}
