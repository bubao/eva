import fs from 'node:fs/promises'
import path from 'node:path'
import { readStore, writeStore } from './store.js'

const CONFIG_FILE = 'config.json'

let instance = null

/**
 * eva 配置快照（记录项目 package.json 与来源路径，供 update 使用）
 */
class Configuration {
  constructor () {
    this.data = null
  }

  static init () {
    if (!instance) instance = new this()
    return instance
  }

  async readProjectPackage (pj = './') {
    return JSON.parse(await fs.readFile(path.resolve(pj, 'package.json'), 'utf8'))
  }

  /**
   * 读取配置；~/.eva/config.json 不存在、或显式 reset 时用项目 package.json 生成快照
   * @param {string} [pj] 项目目录
   * @param {boolean} [reset] 是否强制按 pj 重建（忽略已存快照）
   */
  async getAll (pj = './', reset = false) {
    let data = readStore(CONFIG_FILE)
    if (!data || reset) {
      const pkg = await this.readProjectPackage(pj)
      data = { ...pkg, source: path.resolve(pj), other: data?.other ?? {} }
      writeStore(CONFIG_FILE, data)
    }
    this.data = data
    return data
  }

  /**
   * 对比项目当前依赖与快照差异
   * @returns {{filename:string, data:string}|undefined}
   */
  async isDiffs () {
    if (!this.data) return undefined
    const project = await this.readProjectPackage(this.data.source)
    const current = { ...project.dependencies, ...project.devDependencies }
    const snapshot = { ...this.data.dependencies, ...this.data.devDependencies }
    const currentKeys = new Set(Object.keys(current))
    let diff = 0
    for (const key of currentKeys) {
      if (current[key] !== snapshot[key]) diff += 1
    }
    for (const key of Object.keys(snapshot)) {
      if (!currentKeys.has(key)) diff += 1
    }
    if (diff) {
      return {
        filename: 'config.json',
        data: JSON.stringify({ ...project, source: this.data.source, other: this.data.other })
      }
    }
    return undefined
  }

  async update (data = {}) {
    const pkg = await this.readProjectPackage(this.data.source)
    this.data = {
      ...pkg,
      source: this.data.source,
      other: { ...this.data.other, ...data }
    }
    writeStore(CONFIG_FILE, this.data)
  }

  async delete (key) {
    if (!key) return false
    const pkg = await this.readProjectPackage(this.data.source)
    const other = { ...this.data.other }
    delete other[key]
    this.data = { ...pkg, source: this.data.source, other }
    writeStore(CONFIG_FILE, this.data)
    return true
  }
}

export default Configuration
