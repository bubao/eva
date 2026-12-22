import chalk from 'chalk'
import { DNS_TYPES, lookup, parseTypes } from '../core/dnsresolve.js'

export default function register (program) {
  program
    .command('dns <domain>')
    .alias('dig')
    .description('DNS 查询（A / AAAA / CNAME / MX / TXT / NS）')
    .option('-t, --type <types>', `记录类型，逗号分隔，默认全部（${DNS_TYPES.join('/')}）`)
    .option('-s, --server <ip>', '自定义 DNS 服务器')
    .option('--short', '只输出记录值')
    .action(async (domain, options) => {
      let types
      try {
        types = parseTypes(options.type)
      } catch (error) {
        program.error(error.message)
        return
      }

      try {
        const results = await lookup(domain, types, options.server)
        const rows = results.filter(row => row.values.length)
        if (!rows.length) {
          program.error(`未找到 ${domain} 的 ${types.join('/')} 记录`)
          return
        }
        if (options.short) {
          for (const row of rows) {
            for (const value of row.values) console.log(value)
          }
          return
        }
        for (const row of rows) {
          for (const value of row.values) {
            console.log(`${domain.padEnd(28)} ${chalk.cyan(row.type.padEnd(6))} ${value}`)
          }
        }
      } catch (error) {
        program.error(error.message)
      }
    })
}
