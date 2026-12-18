# DSH 年度宇宙

在右侧栏回顾模型偏好、Token 规模、活跃时间和成就。Canvas 本地绘制，无需 OpenRouter 账号或模型请求。

## 安装

1. 打开 [最新正式版](https://github.com/blkot/dsh-open-universe/releases/latest)，复制发布说明中以 github: 开头、包含完整提交号的一行。
2. 在 DSH 的「插件 → 添加插件」输入框粘贴整行，点击「安装」，按提示启用或重载。无需自行构建。使用 DSH 0.2.2-rc.5 或更高版本。
3. 在其他设备使用同一行地址即可安装相同代码。开发者也可以直接粘贴包含 package.json 的项目目录绝对路径。

### 更新与迁移

插件使用 DSH 自带的插件管理器，不自行检查或下载更新。Git 安装固定到具体提交，不会自动跟随 main。若 DSH 提供对应更新入口，请使用该入口。没有入口时，先卸载插件，再粘贴目标发布页的安装地址。回退时同样使用[历史发布页](https://github.com/blkot/dsh-open-universe/releases)中对应版本的地址。

曾安装 @local/dsh-open-universe 的设备请先移除旧包，再安装 dsh-open-universe。不要同时启用两者。

打开会话 → 右侧边栏 → 开始 → 年度宇宙。已有标签时点击 + 打开开始页。选择年份，点击按钮或进度点切换章节。关闭标签重开可刷新。保存 PNG 不会自动发布。

## 口径和隐私

session.list、follow、page 将可见非空主会话历史传给当前客户端。插件只提取统计字段，不持久化历史，不向第三方上传。独立子代理、删除、不可见或无 usage 的记录不计。数据量大时需要等待。

按 assistant/message 和 compaction/summary 的 totalTokens 汇总，缺失时用输入加输出。使用 request/context 和压缩自身模型。按事件类型、时间、用量及消息 ID（缺失时用序号）近似去重。与账单可能有差异。

按本地时间从 2026 至当年选取。按 Token 排模型与峰值日，按记录数排小时。活跃日指有用量记录的日期。没有在线时长和全站排名。卡片按首位占比 75%、每 6 小时时段、30 个活跃日分档。分享图含模型名、用量和峰值日。

## 开发

pnpm install 后运行 pnpm build 和 pnpm test。client.js 为预构建入口。已在隔离 DSH Web profile 和 Chrome 验证。桌面 WebView 下载路径未验证。


发布时同步更新 package.json 版本与 CHANGELOG.md，提交重新构建的 client.js，再推送对应的 vX.Y.Z 标签。GitHub Actions 校验版本、测试与构建一致性，发布固定安装地址、安装包和 SHA-256 校验值。
