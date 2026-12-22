import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import jpeg from 'jpeg-js'
import QRCode from 'qrcode'
import { decodeQR } from '../src/core/qrdecode.js'

async function tmpDir () {
  return fs.mkdtemp(path.join(os.tmpdir(), 'eva-qr-'))
}

test('PNG 二维码生成后可解码回原文', async () => {
  const dir = await tmpDir()
  try {
    const file = path.join(dir, 'qr.png')
    const payload = 'https://example.com/你好?x=1'
    await QRCode.toFile(file, payload, { width: 320, margin: 2 })
    assert.equal(await decodeQR(file), payload)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('JPEG 无二维码时报错', async () => {
  const dir = await tmpDir()
  try {
    const file = path.join(dir, 'blank.jpg')
    const { data } = jpeg.encode({ data: Buffer.alloc(64 * 64 * 4, 255), width: 64, height: 64 }, 80)
    await fs.writeFile(file, data)
    await assert.rejects(() => decodeQR(file), /未识别到二维码/)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})

test('非图片文件报错', async () => {
  const dir = await tmpDir()
  try {
    const file = path.join(dir, 'plain.txt')
    await fs.writeFile(file, 'not an image')
    await assert.rejects(() => decodeQR(file), /仅支持 PNG \/ JPEG/)
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
})
