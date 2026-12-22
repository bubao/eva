import chalk from 'chalk'
import { describeWeatherCode, forecast, geocode, locateByIP } from '../core/weather.js'

function line (label, value) {
  return `${chalk.gray(label.padEnd(6))} ${value}`
}

/**
 * 天气命令：Open-Meteo（免 key）
 */
export default function register (program) {
  program
    .command('weather [city]')
    .alias('w')
    .description('天气查询（Open-Meteo，免 key；不传城市则按 IP 自动定位）')
    .option('-d, --days <n>', '预报天数（不含今天，最多 15）', '3')
    .action(async (city, options) => {
      const days = Number.parseInt(options.days, 10)
      if (!Number.isInteger(days) || days < 0 || days > 15) {
        program.error('--days 需要是 0-15 的整数')
        return
      }

      try {
        const location = city ? await geocode(city) : await locateByIP()
        if (!city) console.log(chalk.dim('未指定城市，已按 IP 自动定位'))
        const data = await forecast({ ...location, days })
        const c = data.current
        const title = [location.name, location.admin, location.country]
          .filter(Boolean)
          .join(' ')
        console.log(
          `${chalk.bold(title)}  ${chalk.cyan(describeWeatherCode(c.weather_code))}`,
          `${chalk.yellow(`${c.temperature_2m}°C`)}`,
          chalk.gray(`体感 ${c.apparent_temperature}°C`)
        )
        console.log(line('湿度', `${c.relative_humidity_2m}%`))
        console.log(line('风速', `${c.wind_speed_10m} km/h`))
        console.log(line('降水', `${c.precipitation} mm`))

        if (days > 0 && data.daily) {
          console.log(chalk.bold(`\n未来 ${days} 天`))
          const times = data.daily.time ?? []
          for (let i = 1; i <= days && i < times.length; i += 1) {
            console.log(
              `  ${times[i]}  ${describeWeatherCode(data.daily.weather_code[i]).padEnd(6)}` +
                ` ${data.daily.temperature_2m_min[i]} ~ ${data.daily.temperature_2m_max[i]}°C` +
                `  降水 ${data.daily.precipitation_sum[i]}mm`
            )
          }
        }
      } catch (error) {
        program.error(error.message)
      }
    })
}
