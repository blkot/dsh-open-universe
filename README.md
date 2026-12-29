# DSH Open Universe · 年度宇宙

[![License: MITNC-1.1](https://img.shields.io/badge/License-MITNC--1.1-red.svg)](https://github.com/the-shop/mitnc/blob/v1.1/LICENSE)

简体中文 · [English](README.en.md)　 [最新版本](https://github.com/blkot/dsh-open-universe/releases/latest) · [安装与更新](INSTALL.md) · [MITNC-1.1 许可](LICENSE)

**为 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 制作的 [OpenRouter Universe](https://openrouter.ai/universe) 非官方复刻。** 从老式 CRT 终端启程，飞过由你的模型、Token 和活跃日期构成的三座星系，最后回到观测台，拆开属于你的年度卡包。

![模型星系、用量星系和年度轨道全景](docs/screenshots/map.jpg)

我们复刻了原作的交互旅程与视觉风格，独立实现了 3D 场景、统计规则和卡包。项目与 OpenRouter 无官方关联。完整源码、构建脚本和 24 张卡面都在仓库中，无需 OpenRouter 账号或 API 密钥。

## 安装

**从 [DSH Market](https://github.com/dsh-market/dsh-market) 安装（推荐）**

在插件市场搜索 `dsh-open-universe`，选择 `blkot/dsh-open-universe`，安装并启用。之后可在市场的「已安装」中检查更新。

**通过 GitHub 地址安装**

在 DSH 的 **设置 → 插件 → 添加插件** 中粘贴下方地址，选择「安装 → 立即启用」。无需 GitHub 账号或手动构建。

```text
https://github.com/blkot/dsh-open-universe
```

- **DSH 0.3 及以上** 在左侧「新会话」下方点击「年度宇宙」。较早版本从会话右侧栏的「开始 → 年度宇宙」进入。最低支持 0.2.2-rc.5。
- **获取更新** 仓库地址指向最新正式版。如需使用 DSH 原生更新功能，请按[安装指南](INSTALL.md)从插件索引安装。开发提交不会触发更新。
- **显示模式** 浏览器或桌面端支持 WebGL2 时开启 3D 旅程。启用系统的减少动态效果设置或缺少 WebGL2 时，自动使用轻量回顾。

## 从终端到观测台

以下截图来自插件本身，使用示例数据。

| 启程 | 模型星系 |
| --- | --- |
| ![复古终端启动页](docs/screenshots/crt.jpg) | ![模型行星与用量榜](docs/screenshots/models.jpg) |
| 输入署名后按回车。留空或输入 `admin` 可以匿名导出。 | 飞近每颗行星，查看模型排名和占个人全年用量的比例。 |
| **用量星系** | **年度轨道** |
| ![Token 的四种换算](docs/screenshots/usage.jpg) | ![峰值日的发光轨道柱](docs/screenshots/year.jpg) |
| 如果一个 Token 代表一个人，你这一年的用量能填满几座纽约？ | 每根光柱代表一天。选择日期查看用量，或直接飞往峰值日。 |
| **拆开银色卡包** | **年度收藏** |
| ![观测台前的银色卡包](docs/screenshots/pack.jpg) | ![三张年度卡与压轴闪卡](docs/screenshots/cards.jpg) |
| 从左侧或右侧任意高度拖动，沿自己的轨迹撕开银色包装。松手就会自动撕完，也可以直接点击开包。 | 逐张揭晓，保存单卡、合集，或将三张卡和统计一起导出为横版或竖版 PNG。 |

**想直接去领卡？** 用三个导航圆点跳到年度轨道，查看峰值日后返回星图，再回到观测台即可。

**戴上耳机听听。** 第一次点击或按键后，原创配乐会从终端的低声铺垫过渡到开阔的星系主题。拖动卡包能听见银箔撕裂声，最后一张闪卡伴随钟音揭晓。右上角可静音，设置会保存在本机。所有声音均可离线播放。

**每年三张卡，来自三个系列。** 模型偏好、活跃时段、活跃日期各有 8 张候选卡。全年数据会改变卡面，但只要年份和最早可见消息时间不变，三个系列的顺序就不变。任一系列都可能成为最后揭晓的闪卡。

## 年度星图

把常用模型、用量换算和年度足迹与三张卡一起保存。闪卡在中间放大展示，导出的 PNG 保留浅色虹彩晶格。底部铭牌显示年份和可选署名。点击图片查看原图。

<table>
  <tr>
    <td width="76%" align="center"><a href="https://github.com/blkot/dsh-open-universe/blob/stable/docs/screenshots/annual-landscape.png"><img src="docs/screenshots/annual-landscape.jpg" alt="年度星图 · 横版" width="100%"></a></td>
    <td width="24%" align="center"><a href="https://github.com/blkot/dsh-open-universe/blob/stable/docs/screenshots/annual-portrait.png"><img src="docs/screenshots/annual-portrait.jpg" alt="年度星图 · 竖版" width="100%"></a></td>
  </tr>
  <tr>
    <td align="center">横版 · 2400 × 1350</td>
    <td align="center">竖版 · 1350 × 2400</td>
  </tr>
</table>

## 扫描与恢复

**从旧版升级到 0.3.6 后，首次打开会重新扫描一次。** 之后直接读取本机报告。修改署名会沿用缓存，闪卡不变。

- **更新报告**　进入宇宙前选择 `RESCAN`，查看上次扫描时间、会话数和缓存状态，再选择 `RESCAN` 确认。
- **恢复扫描**　部分会话读取失败时，选择 `RETRY FAILED` 重试。宿主会保留成功读取的用量记录五分钟，过期后重新全量扫描。有旧报告时可选 `LAST REPORT`。选择 `CONTINUE` 查看不完整报告不会覆盖缓存，导出前会再次提醒。
- **清除缓存**　在 `RESCAN` 中选择 `CLEAR`，再选 `DELETE`。仅删除当前客户端的报告，保留署名和 DSH 会话。

## 数据与隐私

插件在本机汇总 DSH 当前可见的非空主会话，不保存聊天历史，不额外调用模型，也不上传统计或图片。已登录时，DSH 账号显示名和 ID 用于署名提示。确认的署名保存在本机，之后启动会跳过 login。点击入口页的铅笔可改名，留空或输入 admin 可清除署名。分享前请检查图片中的署名、模型名及用量。

2026 年度星图统计 DSH 宿主本地时间 1 月 1 日零点至 12 月 19 日 06:00 之前的用量。支持宿主扫描时，DSH 在本机完成统计，界面只接收进度与汇总。完整扫描后，当前客户端会缓存年度汇总和卡片结果。已删除、不可见、独立子代理或缺少用量的记录不计入。Token 数可能与账单不同，星体换算仅供类比。

## 许可与致谢

感谢 OpenRouter Universe 团队的创意。项目采用 [MITNC-1.1 源码可用许可证](LICENSE)。第三方组件沿用各自许可，包括 [Three.js](THREE-LICENSE.txt)、[@noble/hashes](NOBLE-HASHES-LICENSE.txt)、[Orbitron](ORBITRON-LICENSE.txt) 和 [VT323](VT323-LICENSE.txt)。

[更新记录](CHANGELOG.md) · [开发文档](DEVELOPMENT.md) · [反馈问题](https://github.com/blkot/dsh-open-universe/issues)
