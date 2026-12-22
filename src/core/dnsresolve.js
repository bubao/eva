import { promises as dns } from 'node:dns'

export const DNS_TYPES = ['A', 'AAAA', 'CNAME', 'MX', 'TXT', 'NS']

const RESOLVERS = {
  A: 'resolve4',
  AAAA: 'resolve6',
  CNAME: 'resolveCname',
  MX: 'resolveMx',
  TXT: 'resolveTxt',
  NS: 'resolveNs'
}

/** 解析并归一化查询类型（逗号分隔） */
export function parseTypes (value) {
  if (!value) return [...DNS_TYPES]
  const list = String(value)
    .split(',')
    .map(item => item.trim().toUpperCase())
    .filter(Boolean)
  for (const type of list) {
    if (!RESOLVERS[type]) throw new Error(`不支持的记录类型：${type}（可选 ${DNS_TYPES.join('/')}）`)
  }
  return [...new Set(list)]
}

function flatten (records, type) {
  // RFC 7505 null MX 写作 "0 ."；部分解析器返回空 exchange，统一补回 "."
  if (type === 'MX') return records.map(row => `${row.priority} ${row.exchange || '.'}`)
  if (type === 'TXT') return records.flat()
  return records.map(String)
}

/**
 * 查询 DNS 记录
 * @param {string} domain
 * @param {string[]} types
 * @param {string} [server] 自定义 DNS 服务器
 * @returns {Promise<{type:string, values:string[]}[]}>
 */
export async function lookup (domain, types = DNS_TYPES, server) {
  const resolver = new dns.Resolver()
  if (server) resolver.setServers([server])

  const results = []
  for (const type of types) {
    try {
      const raw = await resolver[RESOLVERS[type]](domain)
      results.push({ type, values: flatten(raw, type) })
    } catch (error) {
      if (error.code === 'ENOTFOUND' || error.code === 'ENODATA') continue
      throw error
    }
  }
  return results
}
