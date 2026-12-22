import inquirer from 'inquirer'
import chalk from 'chalk'
import { readStore, writeStore } from '../core/store.js'
import { nextOccurrence } from '../core/calendar.js'

const EVENTS_FILE = 'events.json'

function loadEvents () {
  const data = readStore(EVENTS_FILE, [])
  return Array.isArray(data) ? data : []
}

function saveEvents (events) {
  writeStore(EVENTS_FILE, events)
}

function dateText (date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

/** 列出所有纪念日的下一个发生日 */
function list () {
  const events = loadEvents()
  if (!events.length) {
    console.log(chalk.yellow('还没有纪念日，用 `eva countdown add` 添加一个吧'))
    return
  }
  const rows = events
    .map(event => {
      try {
        return { ...event, ...nextOccurrence(event) }
      } catch (error) {
        return { ...event, error }
      }
    })
    .sort((a, b) => (a.days ?? Number.MAX_SAFE_INTEGER) - (b.days ?? Number.MAX_SAFE_INTEGER))

  for (const row of rows) {
    if (row.error) {
      console.log(chalk.red(`${row.name}: ${row.error.message}`))
      continue
    }
    const tag =
      row.calendar === 'lunar'
        ? `农历 ${Math.abs(row.month)}/${row.day}${row.month < 0 ? '（闰月）' : ''}`
        : `公历 ${row.month}/${row.day}`
    let daysText = ''
    if (row.days === 0) daysText = chalk.green.bold('就是今天 🎉')
    else if (row.days > 0) daysText = `还有 ${chalk.cyan(row.days)} 天`
    else daysText = `${chalk.gray(-row.days)} 天前`
    console.log(
      `${chalk.bold(row.name)}  ${tag}（${row.lunarLabel}） -> ${chalk.yellow(dateText(row.date))}  ${daysText}`
    )
  }
}

/** 交互式添加纪念日 */
async function add () {
  const answers = await inquirer.prompt([
    { type: 'input', name: 'name', message: '纪念日名称:', validate: Boolean },
    {
      type: 'list',
      name: 'calendar',
      message: '使用哪种历法:',
      choices: [
        { name: '公历（每年固定月日）', value: 'solar' },
        { name: '农历（自动换算成公历）', value: 'lunar' }
      ],
      default: 'solar'
    },
    {
      type: 'number',
      name: 'year',
      message: '第一次是哪一年（用于计算第几次）:',
      default: new Date().getFullYear()
    },
    { type: 'number', name: 'month', message: '月份 (1-12):', validate: v => v >= 1 && v <= 12 },
    { type: 'number', name: 'day', message: '日期 (1-31):', validate: v => v >= 1 && v <= 31 },
    {
      type: 'confirm',
      name: 'leap',
      message: '是闰月吗?',
      default: false,
      when: a => a.calendar === 'lunar'
    }
  ])

  const events = loadEvents()
  const month = answers.leap ? -Math.abs(answers.month) : Math.abs(answers.month)
  events.push({
    name: String(answers.name),
    calendar: answers.calendar,
    year: Number(answers.year),
    month,
    day: Number(answers.day)
  })
  saveEvents(events)

  const preview = nextOccurrence(events.at(-1))
  console.log(
    chalk.green(`✅ 已添加「${preview.name}」：下一次是 ${dateText(preview.date)}（还有 ${preview.days} 天）`)
  )
}

/** 删除纪念日 */
async function remove (name) {
  let events = loadEvents()
  if (name) {
    const before = events.length
    events = events.filter(e => e.name !== name)
    if (events.length === before) {
      console.log(chalk.yellow(`没有找到名为「${name}」的纪念日`))
      return
    }
  } else {
    if (!events.length) {
      console.log(chalk.yellow('没有可删除的纪念日'))
      return
    }
    const answers = await inquirer.prompt([
      {
        type: 'list',
        name: 'name',
        message: '选择要删除的纪念日:',
        choices: events.map(e => e.name)
      }
    ])
    events = events.filter(e => e.name !== answers.name)
  }
  saveEvents(events)
  console.log(chalk.green('✅ 已删除'))
}

export default function register (program) {
  const countdown = program
    .command('countdown')
    .alias('cd')
    .description('纪念日 / 倒计时（支持公历与农历）')

  countdown.command('list').alias('ls').description('列出所有纪念日').action(list)
  countdown.command('add').alias('a').description('添加纪念日').action(() => add())
  countdown.command('rm [name]').alias('r').description('删除纪念日').action(name => remove(name))

  countdown.action(() => {
    list()
  })
}
