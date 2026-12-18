# 开发与发布

## 本地开发

默认分支 `stable` 用于分发正式版。开发请切换到 `main`。以下命令与发布工作流使用的 Node.js 24、pnpm 11.0.8 兼容。

```sh
git switch main
pnpm install --frozen-lockfile
pnpm build
pnpm test
```

`build.mjs` 将 `src/plugin.js` 及其依赖打包为 `client.js`。DSH 直接加载这个文件，修改客户端后请一起提交构建产物。调试时可以在隔离的 DSH 配置中用项目根目录的绝对路径安装，检查右侧栏、年份切换、翻卡和 PNG 导出。历史验证覆盖 DSH Web 和 Chrome，桌面 WebView 的下载路径仍需单独验证。

## 统计实现

session.list、follow、page 将可见非空主会话历史传给当前客户端。插件只提取统计字段，不持久化历史，不向第三方上传。独立子代理、删除、不可见或无 usage 的记录不计。数据量大时需要等待。

按 assistant/message 和 compaction/summary 的 totalTokens 汇总，缺失时用输入加输出。使用 request/context 和压缩自身模型。按事件类型、时间、用量及消息 ID（缺失时用序号）近似去重。与账单可能有差异。

按本地时间从 2026 至当年选取。按 Token 排模型与峰值日，按记录数排小时。活跃日指有用量记录的日期。没有在线时长和全站排名。卡片按首位占比 75%、每 6 小时时段、30 个活跃日分档。分享图含模型名、用量和峰值日。

## 发布正式版

1. 在 `main` 更新 `package.json` 的版本号和 `CHANGELOG.md` 的对应章节，运行构建与测试，提交并推送。
2. 在发布提交上创建与版本匹配的 `vX.Y.Z` 标签并推送。仅推送普通提交不会发布。
3. [Release 工作流](.github/workflows/release.yml) 校验版本、测试与构建产物，生成安装包和 SHA-256 校验文件，创建 GitHub Release。
4. [索引脚本](scripts/publish-index.mjs) 只选取已公开发布的正式版本，按版本号降序排列。它将 `stable` 推进到最高正式版，同步更新 `index` 分支的 `index.json`。草稿、预发布和仅有标签的提交不进入索引。
5. 核对发布页附件、默认分支提交和[公开索引](https://raw.githubusercontent.com/blkot/dsh-open-universe/index/index.json)的版本及提交号。若发布成功但同步失败，可手动运行 Release 工作流重新同步。
