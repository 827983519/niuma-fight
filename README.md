# 牛马开饭 · 深圳上川

在深圳宝安上川经营一间猪脚饭店。平时自动接街坊小单，等本机 AI 任务时，合伙人会根据工作内容在街区走动，记录到的 Token 让卤锅加餐，还能招来特别团餐。

![上川街区地图底图](Web/shangchuan.png)

## 在 Mac 上玩

在安装了 Xcode Command Line Tools 的 macOS 13 或更高版本上，从仓库根目录运行以下命令。生成的应用就放在仓库旁边，无需 npm、浏览器插件或 API 密钥。

```sh
./build.sh
open "../牛马开饭.app"
```

双击 `Web/index.html` 也能独立试玩。浏览器模式的「模拟试玩」按钮推进一轮样例进度。这份存档和本机实况完全分开。旧版小镇在 Git 的 `5344eac` 版本。

## 开张第一天

1. 点左下角工牌查本机任务和子助手，点某一轮看状态和最近动作。Codex 轮次支持尝试跳回原会话。点右上角问号可查看接入说明。
2. 左上角「自动接单」显示下次出餐倒计时。每 45 秒做 2 份，默认卖给街坊 1 份，起价 ¥12，另 1 份攒进库存。没有任务和已知用量时也照常营业。点进去可以暂停所有自动销售，备餐继续。重新打开时最多补算 30 分钟。
3. 卤锅每累计 50,000 个有记录的 Token 额外出一锅，起步 10 份，并带来 1 单特别团餐。每单 4 份，每份起价 ¥28，轮流送往科技园、欢乐港湾、体育场、工业区和美食街。库存足够时，每次日常出餐可额外自动送 1 单。首次打开计入本机当天可读的记录，升级前已结算的用量不会重发团餐。
4. 点红屋顶总店或「后厨」手动接单。正在配菜的订单会为你留餐，按备注选对小菜每份多赚 5 元。到上川市场学菜，雇师傅提高出锅量，收银员每锅额外自动卖 5 份，送餐员扩大上川站外卖单。签下两间待租铺面，可提高全店产量或售价。
5. 点右侧「全图」查看 12 个地点，金色标签标出当前特别团餐。点地点直接操作，点空地放大到附近，定位键回总店。可滚轮缩放、拖动平移。地图按深圳生活场景重新布局，街区距离和价格均为游戏设定。
6. 衣柜可分别为每位合伙人改名、挑人物、肤色、穿搭和配饰。按 ⌘P 切换悬浮窗，关窗后点菜单栏餐具图标恢复，⌘Q 完全退出。

## 本机适配范围

这些读取器依赖客户端的本地文件格式。文件格式或安装路径变化时，有些信息可能无法读取。网页端会话和第三方云端额度不在范围内。

| 来源 | 数据路径与限制 |
|---|---|
| Codex 桌面端 / CLI | 默认 `~/.codex` 的 `state_5.sqlite`、`thread_history_1.sqlite` 和会话 JSONL 需要同时存在。分轮读取累计用量、父子关系、公开进度和操作类别。只使用会话累计值时，缺少基线的第一段无法计量。 |
| Claude Code | `~/.claude/projects` 的 JSONL，含 subagents。按助手消息 ID 去重，计入输入、输出、缓存读写。流式或不完整的记录可能低估用量。 |
| Gemini CLI | `~/.gemini/tmp/*/chats/session-*.json` 或 JSONL，按消息读取 tokens.total。普通网页聊天无法读取。 |
| Trae、Cursor | 可选本地事件接入，见下方。报告活动和结束状态，默认不提供可验证的 Token。 |
| GitHub Copilot | CLI 的 `~/.copilot/session-state/*/events.jsonl`，有 assistant.usage 才计量。兼容 VS Code 的 chatSessions JSON 中有 Copilot 来源标记的请求，只展示状态。 |
| Cline、Roo Code | VS Code 默认 globalStorage 下的 tasks/ui_messages.json，按请求统计已记录的用量。 |
| OpenCode | 默认 `~/.local/share/opencode/opencode.db` 的 session 和 message 表。按助手消息计量。 |

Codex 之外的来源按当天的会话合并。没有结束信号的记录可能只显示「最近有记录」。长期无更新的执行标记会转为「状态待核实」。窗口数只统计当前桌面可见的 ChatGPT 和 Codex 主窗口，和会话数量分别计数。任务清单包括失败和中断，已实际消耗的用量仍计入生产。各工具对缓存和推理的口径不同，数据不是账单或剩余额度。应用完全退出后，跨过日期的历史不会全量补算。

### 可选接入 Trae 和 Cursor

在正式版 Mac 应用中点工牌 → 合伙人与接入 → 接入 → 复制 Hooks 配置。保持已构建的应用路径固定。把生成的条目合并进自己使用的客户端 Hooks 设置，保留现有条目。应用不会自动修改配置。

- Trae 中国版可使用 `~/.trae-cn/hooks.json`，也可使用受信任项目下的 `.trae/hooks.json`。参考 [TRAE Hook 配置](https://docs.trae.cn/ide_hook-configuration-reference)。
- Cursor 可使用 `~/.cursor/hooks.json`。参考 [Cursor Hooks](https://cursor.com/docs/agent/hooks)。

回调只读标准输入，记录匿名编号、时间、状态与动作类别，不输出审批结果。通过移除相应条目停止接入。移动应用后需更新命令路径。

## 存储和测试

- 运行时无联网请求。只读扫描支持的本机日志，界面可显示项目文件夹名、文件名和最近一条 Codex 公开进度。不复制会话正文或工具输出到存档。合伙人、自定义名字、库存和用量去重记录存于 macOS 偏好域 `local.niuma.shangchuan`，选配事件存于 `~/Library/Application Support/Niuma/Activity`。
- `Tests/run.sh` 需要 Node.js 和 Python 3，使用临时模拟记录验证九种来源、重复事件、权限等待、重启和经营结算。
- `Tests/run.sh --ui` 另需 Playwright 和 Chrome。可用 `PLAYWRIGHT_DIR` 指向 playwright 包路径、`CHROME` 指定可执行文件。它还会构建临时测试应用，用本机记录验证原生窗口、菜单栏和页面通信，不写正式存档。
- 玩法范围见 [方案](docs/PLAN.md)，场景素材见 [美术记录](docs/ART.md)。
