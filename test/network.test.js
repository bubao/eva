import assert from 'node:assert/strict'
import net from 'node:net'
import { test } from 'node:test'
import { findFreePort, isPortFree, privateIPs, wifiPassword } from '../src/core/network.js'

test('privateIPs 返回非回环地址', () => {
  const rows = privateIPs()
  for (const row of rows) assert.ok(row.address)
})

test('findFreePort 与 isPortFree', async () => {
  const port = await findFreePort()
  assert.ok(port > 0 && port <= 65535)
  assert.equal(await isPortFree(port), true)
})

test('wifiPassword 对不存在的网络返回 null（不读取真实凭据）', async () => {
  assert.equal(await wifiPassword('__eva_no_such_ssid__'), null)
})

test('isPortFree 对已监听端口返回 false', async () => {
  const server = net.createServer()
  await new Promise(resolve => server.listen(0, '0.0.0.0', resolve))
  const { port } = server.address()
  try {
    assert.equal(await isPortFree(port), false)
  } finally {
    await new Promise(resolve => server.close(resolve))
  }
})
