import cliProgress from 'cli-progress'
import { byteSize } from '../utils/format.js'

let instance = null

/**
 * 命令行进度条（基于 cli-progress）
 */
class ProgressBar {
  /**
   * @param {{description?: string, bar_length?: number}} [props]
   */
  constructor (props = {}) {
    this.description = props.description || 'Progress'
    this.length = props.bar_length || 50
    this.bar = null
  }

  /**
   * 单例初始化
   * @static
   * @param {{description?: string, bar_length?: number}} [props]
   * @returns {ProgressBar}
   */
  static init (props = {}) {
    if (!instance) instance = new this(props)
    else if (props.description) {
      instance.description = props.description
      instance.length = props.bar_length || instance.length
    }
    return instance
  }

  ensureStarted (total) {
    if (!this.bar) {
      this.bar = new cliProgress.SingleBar(
        {
          format: (options, params, payload) =>
            [
              payload.description,
              `${params.percentage}%`,
              params.bar,
              `${payload.value}/${payload.total}`,
              payload.speed,
              payload.status
            ]
              .filter(Boolean)
              .join(' '),
          barCompleteChar: '█',
          barIncompleteChar: '░',
          barsize: Math.min(this.length, 40),
          hideCursor: true,
          stopOnComplete: false,
          gracefulExit: true
        },
        cliProgress.Presets.shades_classic
      )
      this.bar.start(total, 0, this.payload(0, total))
    } else if (total !== undefined && total !== this.bar.getTotal()) {
      this.bar.setTotal(total)
    }
  }

  payload (completed, total, extra = {}) {
    return {
      description: this.description,
      value: extra.type ? completed : byteSize(completed),
      total: extra.type ? total : byteSize(total),
      speed: extra.speed ? `${byteSize(extra.speed)}/s` : '',
      status: extra.status || ''
    }
  }

  /**
   * 渲染进度
   * @param {{completed:number, total:number, speed?:number, hiden?:boolean, type?:boolean, status?:{down?:string,end?:string}}} opts
   */
  render (opts) {
    const { completed, total, speed, hiden, type } = opts
    this.ensureStarted(total)
    const finished = total > 0 && completed >= total
    const status = opts.status || {}
    const statusText = finished ? status.end || '已完成' : status.down || '正在下载'
    if (finished && hiden) {
      this.bar.update(total, this.payload(completed, total, { type, speed, status: '' }))
      this.bar.stop()
      return
    }
    this.bar.update(completed, {
      ...this.payload(completed, total, { type, speed }),
      status: statusText
    })
  }
}

export default ProgressBar
