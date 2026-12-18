# DSH 年度宇宙

在右侧栏回顾模型偏好、Token 规模、活跃时间和成就。Canvas 本地绘制，无需 OpenRouter 账号或模型请求。

## 安装

克隆本仓库或解压源码压缩包。在 DSH 插件安装输入框中粘贴包含 package.json 的项目根目录绝对路径，启用 @local/dsh-open-universe 并重载。手工配置时将目录链接到目标 profile 的 node_modules/@local/dsh-open-universe，在 profile 的 package.json 中添加同名 link: 依赖并追加到 dsh.profile.bundles。保留原有条目，仅安装依赖不足以启用。

打开会话 → 右侧边栏 → 开始 → 年度宇宙。已有标签时点击 + 打开开始页。选择年份，点击按钮或进度点切换章节。关闭标签重开可刷新。保存 PNG 不会自动发布。

## 口径和隐私

session.list、follow、page 将可见非空主会话历史传给当前客户端。插件只提取统计字段，不持久化历史，不向第三方上传。独立子代理、删除、不可见或无 usage 的记录不计。数据量大时需要等待。

按 assistant/message 和 compaction/summary 的 totalTokens 汇总，缺失时用输入加输出。使用 request/context 和压缩自身模型。按事件类型、时间、用量及消息 ID（缺失时用序号）近似去重。与账单可能有差异。

按本地时间从 2026 至当年选取。按 Token 排模型与峰值日，按记录数排小时。活跃日指有用量记录的日期。没有在线时长和全站排名。卡片按首位占比 75%、每 6 小时时段、30 个活跃日分档。分享图含模型名、用量和峰值日。

## 开发

pnpm install 后运行 pnpm build 和 pnpm test。client.js 为预构建入口。已在隔离 DSH Web profile 和 Chrome 验证。桌面 WebView 下载路径未验证。
