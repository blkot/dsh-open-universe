# dsh-open-universe

把 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 一年的模型使用记录，变成一段可在本地探索的 3D 年度宇宙：模型星系、Token 尺度场景、逐日年度轨道、观测台，以及装有三张年度成就卡的闪卡卡包。

[English](README.md) | 中文

## 功能

- **本地 3D 旅程** —— 在模型星系、Token 尺度场景和年度轨道之间飞行，拆开闪卡卡包并导出分享图。
- **DSH 左侧入口** —— DSH 0.3+ 会在左侧栏「新会话」下方、工作区/会话搜索上方显示 **年度宇宙**，点击后在主面板打开。旧版 DSH 保留右侧栏的引导入口。
- **模拟终端登录与可修改署名** —— 启动时在模拟 Unix CRT 内输入用户名（支持中文 / English）。自定义名字在终端显示为 `用户名@dsh`，并出现在旅程、卡片和年度星图中；留空或输入 `admin` 时终端提示符显示 `admin@dsh`，卡片与星图不显示署名。启动界面的用户名 / YEAR IN TOKENS 行左侧有笔状编辑图标，可返回登录提示修改后继续。
- **DSH 账号建议** —— 当前 DSH 已登录时，只读取账号显示名与 ID 作为登录建议。
- **年度统计与成就卡** —— 汇总 Token 总量、主要模型、峰值日期与使用时段，并按模型占比、活跃时段和活跃日生成三张成就卡。
- **本地导出** —— 年度星图、收藏合集与单卡均由本地画布生成。
- **轻量回退** —— 减少动态效果或不支持 WebGL2 时使用 2D 轻量回顾。
- **彩色晶格闪卡** —— 第三张卡面带有晶格与棱镜色散着色器特效。

## 环境要求

- DeepSeek Harness `>= 0.2.2-rc.5`，Web 或 Desktop GUI。
- 左侧主面板入口需要 DSH `0.3+`；旧版 DSH 使用右侧栏入口。
- 3D 旅程需要 WebGL2；减少动态效果或不支持 WebGL2 时回退到 2D 回顾。

## 安装

在 DSH 的 **插件 → 添加插件**（设置 → 插件 → 添加插件）中粘贴仓库地址，点击 **安装 → 立即启用**：

```text
https://github.com/blkot/dsh-open-universe
```

仓库默认分支是 `stable`，因此该地址安装的是最新正式版，无需 GitHub 账号或手动构建。

希望在 DSH 内发现后续正式版，可按 [INSTALL.md](INSTALL.md) 添加自定义插件索引，并从索引安装：

```text
https://raw.githubusercontent.com/blkot/dsh-open-universe/index/index.json
```

曾安装 `@local/dsh-open-universe` 的设备请先移除旧包，再安装 `dsh-open-universe`；不要同时启用两者。

## 使用

1. 打开插件：
   - DSH 0.3+：点击左侧栏「新会话」下方、搜索区上方的 **年度宇宙**，在主面板打开。
   - 旧版 DSH：打开会话 → 右侧边栏 → **开始 → 年度宇宙**。
2. 在 CRT 的 `login:` 提示后输入名字（支持中文 / English），或直接按 Enter（留空 / 输入 `admin`）使用默认 admin 用户。
3. 按章节前进：启程 / 观测台 → 星图 → 模型 → 用量 → 轨迹 → 开包 → 分享。
4. 在启动界面点击 `用户名 / YEAR IN TOKENS` 行左侧的笔状图标，会返回 CRT 用户名输入界面；确认新名字后旅程继续，卡面、收藏标题和年度星图同步使用新名字。

插件不增加设置面板，无需额外配置。

## 用户名与 DSH 账号

- 登录提示直接绘制在模拟 Unix CRT 内，通过隐藏输入层接收键盘和输入法文本，因此支持中文 / English，且不会出现突兀的输入框。按 Enter 确认。
- 自定义名字在终端和旅程中显示为 `用户名@dsh`，并刻印在三张成就卡、收藏合集与年度星图上。使用留空或 `admin` 默认用户时，提示符显示 `admin@dsh`，卡片与星图不刻印署名。
- DSH 已登录且 `remote.account.getProfile` 可用时，插件只读取账号显示名 `name` 与 `id` 作为登录建议，并在登录界面显示账号信息；不读取 `contact`、头像或凭据。接口不可用或未登录时回退为手动输入。

## 数据与隐私

- 插件只读取当前 DSH 客户端可见的非空主会话历史（`session.list`、`session.follow`、`session.page`），跳过空白、子代理与 side 会话，不持久化历史。
- 统计和画面都在浏览器本地生成。插件不发起额外模型请求，不需要 OpenRouter 账号，也不会上传任何数据。
- Token 按 `assistant/message` 和 `compaction/summary` 的 `usage.totalTokens` 汇总（缺失时用输入 + 输出），归属到 `request/context` 中的模型或压缩模型。按事件类型、时间、用量与消息 ID（缺失时用序号）近似去重，结果可能与账单存在差异。
- PNG 导出只在本机画布生成并经浏览器保存，不会自动发布。

## 实现方式

| 部分 | 文件 | 职责 |
|---|---|---|
| 组合包 | `cordis.patch.yml`、`index.js` | DSH 组合包补丁；Host 入口有意留空。 |
| 客户端入口 | `src/plugin.js` → `client.js` | 注册左侧 `sidebar.panellist` + `main`，同时保留旧版 `sidebarRightTabs` + `sidebar.right.pane.tab`。 |
| 旅程 | `src/story.js`、`src/space/` | Shadow DOM 场景、观测台终端、模型/用量/年度系统、飞行镜头、卡包与闪卡粒子。 |
| 数据 | `src/data.js` | 会话分页、模型归属与年度聚合。 |
| 画面导出 | `src/art.js` | 年度星图布局与画布导出。 |
| 用户名 | `src/name.js` | 用户名规范化、账号文案与修改对话框。 |
| 回退 | `src/fallback.js` | 减少动态效果或无 WebGL2 时的 2D 回顾。 |

## 开发

需要 Node.js 24 与 pnpm 11.0.8（与 CI 一致）：

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm test
```

`build.mjs` 将 `src/plugin.js` 及依赖打包为 `client.js`，内嵌 Three.js、Orbitron/VT323 字体和 WebP 插画。构建产物 `client.js` 随仓库提交，修改客户端后需一起提交。开发与发布细节见 [DEVELOPMENT.md](DEVELOPMENT.md)。

## 限制

- 统计来自本地事件日志的近似汇总，不等于账单；不提供在线时长或全站排名。
- DSH 账号建议是只读的尽力而为功能；未登录或旧版 DSH 使用手动输入。
- [docs/card-pack-expansion.md](docs/card-pack-expansion.md) 是 24 张卡包扩充的设计稿，当前版本仍为三个维度各一张卡。
- 卡包撕口暂未实现持续跟随指针；点击或拖动超过阈值后开包。
- PNG 下载已在 DSH Web 与 Chrome 验证，桌面 WebView 的下载路径仍需单独验证。

## 第三方许可

- Three.js r178 — MIT（[THREE-LICENSE.txt](THREE-LICENSE.txt)）
- Orbitron — SIL Open Font License 1.1（[ORBITRON-LICENSE.txt](ORBITRON-LICENSE.txt)）
- VT323 — SIL Open Font License 1.1（[VT323-LICENSE.txt](VT323-LICENSE.txt)）
