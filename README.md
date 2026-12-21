# 夜局 · Night Table

[打开桌游大厅](https://logannii.github.io/night-table/)

中英双语浏览器桌游。无需注册，所有分数仅在当局有效。点击卡片查看规则，选择「单人练习」或「创建房间」。房主可以分享六位房间码或邀请链接，至少两位玩家即可开始，可用电脑陪练补位。

| 游戏 | 人数 | 玩法 |
| --- | --- | --- |
| 暗牌狙击 | 2–6 | 原创。用明暗牌和公共牌组成三张牌，暗投积分，预测对手的最强牌型 |
| 双峰算局 | 2–6 | 原创。从四张牌中选三张，按顺序计算，争夺两个动态目标 |
| 九子棋 | 2 | 传统棋，采用三子可飞规则 |
| 虎羊棋 | 2 | 传统非对称棋，围住四虎或捕获五羊 |

独立制作，非节目官方产品。无真钱下注或兑换功能。封面是项目内的原创 SVG 图形。

## 联机与隐私

- 静态网页由 GitHub Pages 提供。仅在联机时从 jsDelivr 或 unpkg 加载 PeerJS 1.5.5，通过公共 PeerServer 配对，使用 WebRTC 数据通道交换指令与个人视图。
- 房主浏览器是裁判，内存中持有完整牌局。普通客人仅收到本人可见的数据。房主能检查底牌，请只与信任的朋友分享房间码。点对点连接可能让玩家获知彼此的 IP 地址。
- 昵称存于本机 localStorage，临时座位凭据存于标签页 sessionStorage。客人在游戏中掉线后，在同一标签页用原昵称和房间码重新加入。房主刷新、休眠或关闭页面可能导致房间解散，无持久化、账号或房主迁移。
- 学校、公司网络和某些 NAT 环境可能阻止 WebRTC，公共信令服务也可能临时不可用。可换网络重试。单人练习无需联机服务。

## 开发

用 Node.js 20+ 运行 `npm test`，无需安装依赖。运行 `python3 -m http.server 8000` 后访问 http://localhost:8000/ 。推送到 main 分支后由 GitHub Pages 从根目录部署。

- engine.js 处理规则、结算、电脑玩家和个人视图。
- room.js 管理房间、重连及 PeerJS 通道。
- app.js、art.js、style.css 和 index.html 提供界面与插画。

## English

[Play Night Table](https://logannii.github.io/night-table/). Choose **EN** in the header or invite form. Each player can switch language independently, even during a game. Choose **Create room** and share the code, or select **Practice** for a bot match. Blind Shot and Split Summit are original games for 2–6 players. Nine Men’s Morris and Bagh Chal are traditional games for two.

Keep the host tab open. The host has the full game state, so play with friends you trust. WebRTC may reveal network addresses. PeerJS Cloud handles signalling. Some networks block peer connections. Guests can rejoin in the original tab with their nickname and code. No real money or persistent accounts.
