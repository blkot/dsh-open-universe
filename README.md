# DSH 年度宇宙

在右侧栏回顾模型偏好、Token 规模、活跃时间和成就。Canvas 本地绘制，无需 OpenRouter 账号或模型请求。

## 安装

在 DSH 的「插件 → 添加插件」输入框粘贴以下公开地址，点击「安装 → 立即启用」。无需 GitHub 账号或手动构建。适用于 DSH 0.2.2-rc.5 及以上版本。

~~~text
https://github.com/blkot/dsh-open-universe
~~~

默认分支 stable 只跟随[正式发布](https://github.com/blkot/dsh-open-universe/releases)。日常开发在 main，普通提交和预发布不会推进 stable。

### 在 DSH 中发现新版

DSH 0.2.2-rc.5 不会为普通仓库地址自动订阅 GitHub Releases。直接安装后，可卸载并用同一地址重装以升级。希望在 DSH 中发现新版的用户，请从以下索引安装。

1. 在「插件」中启用「自定义插件索引」，进入「发现 → 添加索引源」。
2. 粘贴下方索引 URL，添加后从「发现」安装年度宇宙。若已用普通仓库地址或本地路径安装，请先卸载旧安装再切换来源。
3. 在「发现」刷新索引查看兼容的正式版，按提示确认更新。索引不提供开发提交或测试版。插件本身不会静默更新。

~~~text
https://raw.githubusercontent.com/blkot/dsh-open-universe/index/index.json
~~~

曾安装 @local/dsh-open-universe 的设备请先移除旧包，再安装 dsh-open-universe。不要同时启用两者。

打开会话 → 右侧边栏 → 开始 → 年度宇宙。已有标签时点击 + 打开开始页。选择年份，点击按钮或进度点切换章节。关闭标签重开可刷新。保存 PNG 不会自动发布。

## 口径和隐私

session.list、follow、page 将可见非空主会话历史传给当前客户端。插件只提取统计字段，不持久化历史，不向第三方上传。独立子代理、删除、不可见或无 usage 的记录不计。数据量大时需要等待。

按 assistant/message 和 compaction/summary 的 totalTokens 汇总，缺失时用输入加输出。使用 request/context 和压缩自身模型。按事件类型、时间、用量及消息 ID（缺失时用序号）近似去重。与账单可能有差异。

按本地时间从 2026 至当年选取。按 Token 排模型与峰值日，按记录数排小时。活跃日指有用量记录的日期。没有在线时长和全站排名。卡片按首位占比 75%、每 6 小时时段、30 个活跃日分档。分享图含模型名、用量和峰值日。

## 开发

pnpm install 后运行 pnpm build 和 pnpm test。client.js 为预构建入口。已在隔离 DSH Web profile 和 Chrome 验证。桌面 WebView 下载路径未验证。

开发请检出 main。发布时同步更新 package.json 和 CHANGELOG.md，重新构建 client.js，提交至 main，并推送对应的 vX.Y.Z 标签。工作流在 GitHub Release 发布成功后才同步 stable 和 index。可手动运行 Release 工作流重新同步已发布版本。
