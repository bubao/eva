import os from 'node:os'
import net from 'node:net'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

/** 本机 IPv4 地址（排除回环） */
export function privateIPs () {
  const result = []
  for (const [name, list] of Object.entries(os.networkInterfaces())) {
    for (const info of list ?? []) {
      const family = String(info.family).includes('4') ? 'IPv4' : 'IPv6'
      if (!info.internal && !info.address.startsWith('fe80:')) {
        result.push({ name, address: info.address, family })
      }
    }
  }
  return result
}

/** 公网 IP：多源兜底 */
export async function publicIP (timeout = 8000) {
  const providers = [
    async () => {
      const res = await fetch('https://api.ipify.org?format=json', {
        signal: AbortSignal.timeout(timeout)
      })
      return (await res.json()).ip
    },
    async () => {
      const res = await fetch('https://api.ip.sb/ip', {
        signal: AbortSignal.timeout(timeout)
      })
      return (await res.text()).trim()
    }
  ]
  for (const provider of providers) {
    try {
      const ip = await provider()
      if (ip) return ip
    } catch {
      // 尝试下一个源
    }
  }
  throw new Error('获取公网 IP 失败')
}

/** 端口是否空闲 */
export function isPortFree (port) {
  return new Promise(resolve => {
    const server = net.createServer()
    server.once('error', () => resolve(false))
    server.listen(port, '0.0.0.0', () => server.close(() => resolve(true)))
  })
}

/** 让系统分配一个空闲端口 */
export function findFreePort () {
  return new Promise((resolve, reject) => {
    const server = net.createServer()
    server.once('error', reject)
    server.listen(0, '0.0.0.0', () => {
      const { port } = server.address()
      server.close(() => resolve(port))
    })
  })
}

/**
 * 读取当前连接的 Wi-Fi
 * @returns {Promise<{ssid:string, device?:string}|null>}
 */
export async function currentWifi () {
  try {
    if (process.platform === 'darwin') return await darwinCurrent()
    if (process.platform === 'linux') return await linuxCurrent()
    if (process.platform === 'win32') return await winCurrent()
    return null
  } catch {
    return null
  }
}

/**
 * 从系统存储读取 Wi-Fi 密码（取不到返回 null）
 * @param {string} ssid
 */
export async function wifiPassword (ssid) {
  try {
    if (process.platform === 'darwin') return await darwinPassword(ssid)
    if (process.platform === 'linux') return await linuxPassword(ssid)
    if (process.platform === 'win32') return await winPassword(ssid)
    return null
  } catch {
    return null
  }
}

/** macOS：当前 SSID */
async function darwinCurrent () {
  const { stdout: ports } = await execFileAsync('networksetup', ['-listallhardwareports'])
  const lines = ports.split('\n')
  let device
  for (let index = 0; index < lines.length; index += 1) {
    if (lines[index].includes('Hardware Port: Wi-Fi')) {
      device = lines[index + 1]?.split(':')[1]?.trim()
      break
    }
  }
  if (!device) return null
  const { stdout: info } = await execFileAsync('networksetup', ['-getairportnetwork', device])
  const match = info.match(/Current Wi-Fi Network:\s*(.+)$/m)
  return match ? { ssid: match[1].trim(), device } : null
}

/** macOS：钥匙串中的 AirPort 密码（首次访问可能弹系统授权框） */
async function darwinPassword (ssid) {
  const attempts = [
    ['find-generic-password', '-s', 'AirPort', '-a', ssid, '-w'],
    ['find-generic-password', '-a', ssid, '-w']
  ]
  for (const args of attempts) {
    try {
      const { stdout } = await execFileAsync('security', args, { timeout: 8000 })
      const password = stdout.trim()
      if (password) return password
    } catch {
      // 无条目 / 未授权 / 超时，尝试下一种
    }
  }
  return null
}

/** Linux（NetworkManager）：当前 SSID */
async function linuxCurrent () {
  try {
    const { stdout } = await execFileAsync('nmcli', ['-t', '-f', 'active,ssid', 'dev', 'wifi'])
    for (const line of stdout.split('\n')) {
      const [active, ssid] = line.split(':')
      if (active === 'yes' && ssid) return { ssid }
    }
  } catch {
    // nmcli 不可用时回退 iwgetid
  }
  try {
    const { stdout } = await execFileAsync('iwgetid', ['-r'])
    const ssid = stdout.trim()
    return ssid ? { ssid } : null
  } catch {
    return null
  }
}

/** Linux（NetworkManager）：活跃无线连接或同名配置的 PSK */
async function linuxPassword (ssid) {
  try {
    const { stdout } = await execFileAsync('nmcli', ['-t', '-f', 'NAME,TYPE', 'connection', 'show', '--active'])
    for (const line of stdout.split('\n')) {
      const [name, type] = line.split(':')
      if (type !== '802-11-wireless' || !name) continue
      const psk = await nmcliPsk(name)
      if (psk) return psk
    }
  } catch {
    // 忽略，走 SSID 兜底
  }
  return nmcliPsk(ssid)
}

async function nmcliPsk (name) {
  try {
    const { stdout } = await execFileAsync(
      'nmcli',
      ['-s', '-g', '802-11-wireless-security.psk', 'connection', 'show', name],
      { timeout: 8000 }
    )
    const psk = stdout.trim()
    return psk || null
  } catch {
    return null
  }
}

/** Windows：当前 SSID */
async function winCurrent () {
  const { stdout } = await execFileAsync('netsh', ['wlan', 'show', 'interfaces'])
  const match = stdout.match(/^\s*SSID\s*:\s*(.+?)\s*$/m)
  return match ? { ssid: match[1] } : null
}

/** Windows：netsh 明文密钥（需要管理员权限） */
async function winPassword (ssid) {
  try {
    const { stdout } = await execFileAsync('netsh', ['wlan', 'show', 'profile', `name=${ssid}`, 'key=clear'])
    const match = stdout.match(/^\s*(?:Key Content|关键内容)\s*:\s*(.+?)\s*$/m)
    return match ? match[1] : null
  } catch {
    return null
  }
}

/**
 * 查询占用端口的监听进程
 * @returns {{pid:number, command:string, user:string, name:string}[]}
 */
export async function portListeners (port) {
  if (process.platform === 'win32') {
    const { stdout } = await execFileAsync('netstat', ['-ano'])
    const rows = []
    for (const line of stdout.split('\n')) {
      if (!line.includes(`:${port} `)) continue
      const parts = line.trim().split(/\s+/)
      if (parts[3] === 'LISTENING' || parts[3] === 'LISTEN') {
        rows.push({ pid: Number(parts.at(-1)), command: '', user: '', name: parts.slice(0, -1).join(' ') })
      }
    }
    return rows
  }

  let stdout
  try {
    ({ stdout } = await execFileAsync('lsof', ['-nP', `-iTCP:${port}`, '-sTCP:LISTEN']))
  } catch (error) {
    if (error.code === 1) return [] // lsof 无结果
    throw error
  }
  return stdout
    .split('\n')
    .slice(1)
    .filter(Boolean)
    .map(line => {
      const parts = line.trim().split(/\s+/)
      const tcpIndex = parts.indexOf('TCP')
      return {
        command: parts[0],
        pid: Number(parts[1]),
        user: parts[2],
        name: tcpIndex >= 0 ? parts.slice(tcpIndex).join(' ') : parts.at(-1)
      }
    })
}
