# 开发与发布

## 本地开发

默认分支 `stable` 用于分发正式版。开发请切换到 `main`。以下命令与发布工作流使用的 Node.js 24、pnpm 11.0.8 兼容。

```sh
git switch main
pnpm install --frozen-lockfile
pnpm build
pnpm test
pnpm exec playwright install chromium
pnpm test:browser
```

`build.mjs` 将 `src/plugin.js` 及其依赖打包为 `client.js`。宿主端的 src/host-scan.js 单独构建为 host-scan.js，由 index.js 引入。两个构建产物都应随代码提交。调试时可以在隔离的 DSH 配置中用项目根目录的绝对路径安装，检查左侧入口/主面板、旧版右侧栏入口、年份切换、翻卡和 PNG 导出。历史验证覆盖 DSH Web 和 Chrome，桌面 WebView 的下载路径仍需单独验证。

浏览器测试使用合成会话和隔离的浏览器存储运行 WebGL 与降级流程。已安装 Chrome 时可以直接运行 `CHROME_CHANNEL=chrome pnpm test:browser`。普通 PR 和开发分支推送触发只读检查，不触发发布。

## 包体与渲染性能

- 客户端仍然是一个自包含的 `client.js`。esbuild 将动态导入打进同一个文件。注册侧栏时延迟初始化 3D 场景，面板挂载后再初始化，允许播放声音时才展开音频字节。宿主仍需读取客户端文件，运行时无需从 CDN 获取素材。
- `docs/screenshots` 保留 2400 × 1350 和 1350 × 2400 的 PNG 原图。市场和 README 内嵌图使用长边 1440 的 JPEG，点击可从 GitHub stable 查看原图。更新原图时可运行以下命令同步预览。

```sh
for file in docs/screenshots/annual-*.png; do
  magick "$file" -resize '1440x1440>' -strip -sampling-factor 4:2:0 -quality 84 -interlace Plane "${file%.png}.jpg"
done
```

- `pnpm test` 会通过 npm 的打包清单检查市场截图和 README 图片，压缩包预算为 8 MB。打包清单包含 JPEG，排除两张高清 PNG。插件导出仍使用全尺寸 PNG。
- WebGL 的目标上限为交互和转场 60 FPS、星系和卡片待机 30 FPS、终端待机 24 FPS、海报待机 15 FPS。不可见时暂停。持续慢帧时降低高像素密度屏幕的渲染倍率，恢复流畅后逐步调回。测试时分别检查窄侧栏与宽屏面板、隐藏再显示、开包和横竖版导出。

## 统计实现

DSH 所有者通过受保护的 POST /dsh-open-universe/scan 触发宿主扫描。宿主使用 sessionController.list 获取可见列表，以最多 3 路并发调用 sessionQuery.observeSession，逐个释放快照，按原列表顺序去重。响应为 NDJSON，仅传进度和汇总。旧版或受限访问使用客户端 session.list、follow、page，每页最多 100 条消息，并发上限同样为 3。插件只提取统计字段，不持久化历史，不向第三方上传。独立子代理、删除、不可见或无 usage 的记录不计。数据量大时需要等待。

按 assistant/message 和 compaction/summary 的 totalTokens 汇总，缺失时用输入加输出。使用 request/context 和压缩自身模型。有消息 ID 时按事件类型、时间、用量及消息 ID 跨会话去重。缺少 ID 时只在会话内按序号等字段去重，因此没有 ID 的分叉副本仍可能多计。峰值日和活跃小时并列取最早，模型同量时按年度首次使用时间、模型名排序。与账单可能有差异。

宿主通过受 DSH 访问控制保护的 GET /dsh-open-universe/clock 提供时区、截止时间及安装标识。2026 年按宿主本地时间统计至 12 月 19 日 06:00（不含）。浏览器 localStorage 仅缓存年度汇总与卡片，按宿主与访问身份隔离，验证统计结构版本、时区、截止时间与摘要后跳过会话 API。署名不参与校验。插件升级沿用兼容缓存；同版本安装目录被替换时按重装处理。重扫成功才替换缓存。缓存 v2 包含扫描时间和会话数，首次升级从旧统计规则重新扫描一次。RESCAN 中的 CLEAR 仅清除本客户端当前身份的报告，保留署名。扫描失败时可选择重试、恢复有效旧报告或在有部分数据时继续。重试重新列出可见会话，复用本次成功读取的用量记录。宿主最多暂存一份，五分钟后或宿主重启后退回全量扫描。无法确认宿主身份时不读取缓存。按 Token 排模型与峰值日，按记录数排小时。活跃日指有用量记录的日期。没有在线时长和全站排名。模型偏好、活跃时段和活跃日期各有 8 张候选卡。具体规则见 [卡包设计](docs/card-pack-expansion.md) 和 `src/achievements.js`。分享图含三张卡、可选署名、模型名、用量和峰值日。

## 文档与本地化

- `README.md` 为中文主文档，`README.en.md` 为英文文档，顶部互相链接；安装速查见 `INSTALL.md`，版本变更见 `CHANGELOG.md`。
- `locale/en.json` 与 `locale/zh.json` 提供 DSH 插件列表使用的 `meta.title`、`meta.description` 和 `meta.detail`；`meta.detail` 分别指向对应语言的 README。`package.json` 通过 `./locale/*.json` 导出这些文件，并在 `files` 中随包发布。
- 仓库根目录的 `screenshots.json` 按市场展示顺序列出 1 至 8 张截图，路径相对于插件根目录。
- 第三方资源许可位于根目录的 `NOBLE-HASHES-LICENSE.txt`、 `THREE-LICENSE.txt`、`ORBITRON-LICENSE.txt`、`VT323-LICENSE.txt`；24 张成就卡的判定规则位于 `docs/card-pack-expansion.md`。

## 发布正式版

1. 在 `main` 更新 `package.json` 的版本号和 `CHANGELOG.md` 的对应章节，运行构建与测试，提交并推送。
2. 在发布提交上创建与版本匹配的 `vX.Y.Z` 标签并推送。仅推送普通提交不会发布。
3. [Release 工作流](.github/workflows/release.yml) 校验版本、测试与构建产物，同时提供版本化安装包与固定文件名 `dsh-open-universe.tgz`，为两份附件生成 SHA-256 校验文件，创建 GitHub Release。
4. [索引脚本](scripts/publish-index.mjs) 只选取已公开发布的正式版本，按版本号降序排列。它将 `stable` 推进到最高正式版，同步更新 `index` 分支的 `index.json`。草稿、预发布和仅有标签的提交不进入索引。
5. 核对发布页附件、默认分支提交和[公开索引](https://raw.githubusercontent.com/blkot/dsh-open-universe/index/index.json)的版本及提交号。若发布成功但同步失败，可手动运行 Release 工作流重新同步。

## 本地 3D 旅程

`src/story.js` 在独立 Shadow DOM 中管理场景、容器尺寸、输入、切换年份和资源释放。`src/space/` 中的 system、worlds、pack 和 burst 分别负责模型星系、观测台与数据场景、卡包与收藏、闪卡粒子。最后一张为闪卡，换卡后约 220 毫秒触发白闪，粒子持续约 3 秒，卡片按约 210 毫秒的退场动画飞离。选择系统的减少动态效果或不支持 WebGL2 时，使用 `src/fallback.js` 的轻量回顾。

浏览器端包含 Three.js 和两组本地 WebP 插画，不依赖 CDN。实际星球数量为 1 到 3 颗，完整模型名单可在榜单查看。日轨按本地日期序号分布，空日留白，位置对应日期，柱高为经过对数缩放的相对用量。年度图、合集与单卡均由本地画布导出。测试真实历史请使用独立 DSH 配置，勿将会话、导出图或访问令牌提交到仓库。

`src/space/flight.js` 将各章的局部镜头转换到同一星图中，视口变化时重新布局。相机通过阻尼跟踪目标，中途切换保留速度。观测台的 CRT 屏幕采样实时星图，穿越时改变栅格密度并对齐视口。领取时保留观测台背景，以 14 × 22 网格逐步显示银色包装。标题使用随包内嵌的 Orbitron Bold，许可见 `ORBITRON-LICENSE.txt`。

入口优先注册到 `sidebar.panellist` + `main`，位于左侧「新会话」下方、工作区搜索上方，点击后在主面板打开年度宇宙；同时保留 `sidebarRightTabs` 与 `sidebar.right.pane.tab` 右栏入口，兼容尚无主面板导航的旧版 DSH。

### 后续交互计划

卡包撕口实时跟随指针。按下后从当前落点开始，拖动时更新缺口，停住时保持形变，在任意进度松开都自动撕完。当前版本保留点击开包和拖动超过阈值后开包。

### 星系与统计卡

模型榜和用量星图共用卡面，前者展示个人年度 Token 占比，后者用人群、星云、虫洞和神经元表现四种尺度。换算系数根据参考卡的舍入数值估算，属于视觉类比。实际统计不依赖这些系数。星系点阵仅遮罩 WebGL 主画布，按钮、菜单和主文字共用浅色粗细交替扫描纹，榜单与用量卡面不叠加扫描纹，不影响导出图。

### 本地调试导航

按住 Shift 点击左上角 DSH UNIVERSE，可以显示或隐藏章节导航和重播控件。开关只在当前面板有效。宽屏操作区与星系导航在左下角，窄屏导航在顶部。查看星体时可返回全景并保留本次探索进度。打开模型榜、打开用量榜、查看任一活跃日分别标记三站完成。圆点的完成标记仅作提示。手动跳转后从当前站继续，顺序固定为模型星系 → 用量星系 → 年度轨道 → 返回星图 → 返回观测台。跳过的星系无需补看，重新启程会清空完成状态。启程页不使用控件扫描纹。

### 用户名与 DSH 账号

模拟 Unix 启动画面先在 CRT 内完成 `login:` 输入，之后提示符显示 `用户名@dsh`（默认 admin 或留空时显示 `admin@dsh`，卡片、合集与年度星图不刻印署名）。启动界面的用户名 / YEAR IN TOKENS 行左侧有笔状编辑图标，可返回 `login:` 界面编辑用户名并按 Enter 继续。用户名保存在本地 `localStorage`，下次打开有有效署名时跳过 login，直接进入启动进度页。留空或输入 admin 清除署名，下次重新提示。若当前 DSH 已登录，插件调用 `remote.account.getProfile` 读取账号显示名与 ID 作为输入建议，账号和署名均不参与年度卡牌排序；不读取联系人、头像或令牌。账号接口不可用时回退为手动输入。

### 观测台启动

先渲染 CRT，再读取会话和卡面。屏内日志显示读取进度及年度统计，只有统计完成并推进到近景后才开放 Enter。点击屏内入口或按回车进入虫洞，返回时沿用原有的反向栅格转场。标题由本地像素字形与 VT323 绘制，授权见 `VT323-LICENSE.txt`。

## npm 自动发布

从 0.3.4 起，公开包名为 [dsh-open-universe](https://www.npmjs.com/package/dsh-open-universe)。后续正式版由 `.github/workflows/release.yml` 的独立 npm 任务发布。使用 GitHub 托管 runner 和 [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/)，无需保存 npm Token。

- 只有正式版本标签通过测试、构建、GitHub Release 和索引同步后，才会进入发布任务。预发布和手动同步索引均跳过 npm。
- 任务只接受 GitHub 最新正式版。发布前检查安装包的 SHA-512、包名和版本，发布后核对 npm latest 的版本和完整性。若同版本已经存在，只有内容一致才能通过，避免重复上传。
- 若 npm 发布失败，先检查 npm 的 Staged Packages、授权状态和日志。确认原因后在原标签的 Actions 运行中选择 Re-run failed jobs。不要删除标签或覆盖已发布版本。
- npm 授权绑定仓库 `blkot/dsh-open-universe` 和文件名 `release.yml`，权限为 Publish。新绑定须在两天内首次成功发布。若过期，在下次发布前移除失效绑定并重新配置。限制仓库写权限，尤其是工作流和标签的修改权限。

## 音频

`src/sound.js` 负责 3D 和轻量回顾共用的 Web Audio 混音。配乐和拟音由 Sound 原创生成，剪辑后保存在 `src/audio`，构建时内嵌进客户端。运行时无需下载音频。配乐长约 62 秒，首尾交叉淡化，场景切换只调整音量和滤波。闪卡钟音由振荡器叠加，撕包按实际指针移动触发银箔片段。

首次点击或按键解锁播放。右上角开关将静音偏好保存在 `dsh-open-universe:muted`。面板不可见时暂停，卸载时关闭音频上下文。调试时确认反复重扫和重播不会叠加配乐，拖动停顿时撕裂声应随之停止。
