# 安装与使用

本页是中文安装与更新速查；功能、数据与开发说明见 [README.zh.md](README.zh.md) 与 [DEVELOPMENT.md](DEVELOPMENT.md)。

在 DSH 的「插件 → 添加插件」输入框粘贴以下公开地址，点击「安装 → 立即启用」。无需 GitHub 账号或手动构建。适用于 DSH 0.2.2-rc.5 及以上版本。

~~~text
https://github.com/blkot/dsh-open-universe
~~~

## 在 DSH 中发现新版

DSH 0.2.2-rc.5 不会为普通仓库地址自动订阅 GitHub Releases。直接安装后，可卸载并用同一地址重装以升级。希望在 DSH 中发现新版的用户，请从以下索引安装。

1. 在「插件」中启用「自定义插件索引」，进入「发现 → 添加索引源」。
2. 粘贴下方索引 URL，添加后从「发现」安装年度宇宙。若已用普通仓库地址或本地路径安装，请先卸载旧安装再切换来源。
3. 在「发现」刷新索引查看兼容的正式版，按提示确认更新。索引不提供开发提交或测试版。插件本身不会静默更新。

~~~text
https://raw.githubusercontent.com/blkot/dsh-open-universe/index/index.json
~~~

曾安装 @local/dsh-open-universe 的设备请先移除旧包，再安装 dsh-open-universe。不要同时启用两者。

## 打开年度宇宙

在会话页左侧栏「新会话」下方点击「年度宇宙」，在主面板打开。旧版 DSH 仍可从右侧边栏的「开始 → 年度宇宙」打开。选择年份，点击按钮或进度点切换章节；首次启动时在模拟终端内输入署名（留空为默认用户）。保存 PNG 不会自动发布。
