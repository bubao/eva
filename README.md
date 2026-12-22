# eva

Node.js CLI 工具集，ESM、零构建，命令以单文件模块组织在 `src/commands/`。

## 安装

要求 Node.js >= 20（使用全局 `fetch`）。

```sh
git clone https://github.com/bubao/eva
cd eva
bun install     # 或 npm install（需能访问 GitHub 拉取 git 依赖）
npm i -g .
```

> `zhihu-zhuanlan` 是 git 依赖；npmmirror 等禁用 git 依赖的镜像会让 `npm install` 报 `EALLOWGIT`，此时用 `bun install`。

## 命令一览

| 命令 | 别名 | 说明 |
| --- | --- | --- |
| `eva download <url>` | `eva d` | 下载器：断点续传 + cli-progress 进度条 |
| `eva qrcode <str>` | `eva q` | 终端二维码 |
| `eva qrdecode <file>` | `eva qd` | 识别图片中的二维码（PNG / JPEG） |
| `eva qwifi` | `eva qw` | WiFi 连接二维码（`--current` 可读取当前网络） |
| `eva dns <domain>` | `eva dig` | DNS 查询（A / AAAA / CNAME / MX / TXT / NS） |
| `eva countdown` | `eva cd` | 纪念日 / 倒计时：支持公历与农历 |
| `eva weather [city]` | `eva w` | 天气查询（Open-Meteo，免 key；不传城市按 IP 定位） |
| `eva text` | `eva t` | 文本工具组：哈希 / Base64 / 时间戳 / UUID / JSON |
| `eva ip [mode]` | `eva ifconfig` | 本机 / 公网 IP |
| `eva port [port]` | — | 端口占用查询 / 空闲端口查找 |
| `eva zhuanlan [id]` | `eva z` | 知乎专栏导出 Markdown / JSON |
| `eva update [path]` | `eva u` | 对指定项目路径 `git pull` 并全局重装 eva |

全局选项：`-v/--version` 输出版本号，`-h/--help` 查看帮助。

### download

```sh
eva d https://example.com/a.zip              # 下到当前目录
eva d https://example.com/a.zip -o ~/dl -n x.zip   # 指定目录与文件名
eva d https://example.com/a.zip -l 30 --hiden      # 自定义进度条长度、完成后隐藏
```

行为：目标文件不存在时全量下载；已存在则带 `Range` 续传；服务端忽略 `Range` 会回退覆盖重下；遇到 `416` 视为已完成。

### qwifi

```sh
eva qw              # 交互输入 SSID / 密码
eva qw --current    # 读取当前连接的 Wi-Fi（ssid 自动，密码尝试从系统存储读取）
```

`--current`：SSID 直接读系统状态；macOS 用 `security find-generic-password -s AirPort` 从钥匙串取密码（首次可能弹系统授权框，命令 8s 超时），Linux 走 `nmcli`、Windows 走 `netsh`（需管理员）；取不到密码时自动回退为手动输入，不影响无密码网络（留空即可）。

### qrcode / qrdecode

```sh
eva q "https://example.com"        # 生成终端二维码
eva qd screenshot.png              # 识别 PNG / JPEG 图片里的二维码并输出文本
```

### dns

```sh
eva dns example.com                # 查全部常见记录
eva dns example.com -t mx,txt      # 只查指定类型（逗号分隔）
eva dig example.com --short        # 只输出记录值
eva dns example.com -s 223.5.5.5   # 自定义 DNS 服务器
```


### countdown

事件保存在 `~/.eva/events.json`，农历自动换算成公历（闰月缺失时回退同名非闰月）。

```sh
eva cd                 # 列出所有纪念日的下一个发生日与剩余天数
eva cd add             # 交互式添加（可选公历 / 农历、闰月）
eva cd rm <name>       # 删除指定事件；不带名字则交互选择
```

### weather

直连 Open-Meteo（无需 API key），WMO 天气码转中文；不传城市时按公网 IP 自动定位（ip-api.com，失败回退 ipwho.is，定位结果取决于网络出口），结果缓存 24 小时到 `~/.eva/location.json`，过期才重新获取。

```sh
eva w                 # 按当前 IP 自动定位
eva w 北京            # 当前天气 + 未来 3 天
eva w Shanghai -d 7   # 最多 15 天
```

### text

文本与编码工具，支持管道输入（无参数或 `-` 读 stdin）。

```sh
eva t hash hello                # 字符串 sha256
eva t hash -f a.zip -a md5      # 文件哈希
cat a.zip | eva t hash          # stdin 哈希
eva t b64 encode 你好           # Base64 编码
eva t b64 decode 5L2g5aW9       # Base64 解码
eva t ts 1700000000             # 秒 / 毫秒自动识别，也可传日期
eva t uuid 3                    # 生成 3 个 UUID v4
echo '{"b":2,"a":1}' | eva t json --minify
```

### ip / port

```sh
eva ip                 # 本机 + 公网 IP
eva ip private         # 只看本机（排除回环）
eva ip public          # 只看公网（ipify / ip.sb 双源兜底）
eva port 5173          # 查询占用（macOS/Linux 走 lsof）
eva port 5173 -k       # 结束占用进程
eva port --free 3      # 让系统分配 3 个空闲端口
```

### zhuanlan

```sh
eva z <columnId>              # 导出 Markdown 到当前目录
eva z <columnId> -o ~/col -f json   # 同时输出 json
```

### update

```sh
eva u            # 更新默认项目（~/.eva/config.json 记录的项目路径）
eva u <path>     # 指定 eva 所在目录
```

Windows 上只打印手动执行命令，不自动跑安装。

## 开发

```sh
bun install          # 或 npm install
npm test             # node --test（25 例）
npm run lint         # eslint 9 flat config（neostandard）
npm run smoke        # node eva.js --help
```

提交由 husky 钩子把关：pre-commit 跑 lint，commit-msg 跑 commitlint。

## 目录结构

```
eva.js                # 入口，只做启动
src/cli/index.js      # commander 装配
src/commands/         # 每个命令一个文件，默认导出 register(program)
src/core/             # downloader / progress / calendar / weather / text / network / dnsresolve / qrdecode / store / config
src/utils/format.js   # 格式化工具
test/                 # node:test 用例
```

## 许可

MIT
