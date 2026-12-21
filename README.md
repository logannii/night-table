# 夜局 · Night Table

[打开桌游大厅 / Play online](https://logannii.github.io/night-table/)

免注册，点击 EN 或中文切换语言。选择游戏并创建房间，分享六位房间码或邀请链接。可添加电脑陪练。全部积分只用于当局，无充值和兑换。

| 游戏 | 人数 | 玩法 |
|---|---|---|
| 暗牌狙击 · Blind Shot | 2–6 | 两轮下注后，预测一位对手的三张牌型 |
| 双峰算局 · Split Summit | 2–6 | 利用数字和运算符争夺两个目标的奖池 |
| 九子棋 · Nine Men’s Morris | 2 | 先赢两局，逐局选先手，三子可飞 |
| 虎羊棋 · Bagh Chal | 2 | 双棋盘互换角色，每盘走两手后换盘，任一盘先赢即胜 |

原创牌局、传统棋类和原创 SVG 插画。非节目官方产品。棋局每手 90 秒，超时判负，九子棋吃子计入同一手。无节目道具或赛季积分，房间管理员负责选择先手。

## 房间和隐私

GitHub Pages 提供静态网站。房间由 Cloudflare Workers + SQLite Durable Objects 托管。WebSocket 使用休眠接口。每个房间有独立状态，客户端仅接收当前座位可见的牌和行动。

- 房主离线时，管理权移交给首位在线真人。房主重连可回到原座位，不会抢回管理权。候场室可移除离线玩家。
- 真人全部离线后暂停并保留 24 小时。仍有人在线时，断线 60 秒后电脑可代打。棋局倒计时继续，剩余时间不足 60 秒可能先超时。
- 昵称、房间码和座位凭据保存在当前浏览器。重连时使用原浏览器、昵称和房间码。清除站点数据、更换设备或结束无痕会话会丢失座位。仅与可信玩家分享链接。
- 服务器保存对局、昵称和座位凭据。空房过期后清除当前房间记录。未实现跨设备账户、旁观和公开匹配。
- 旧版 PeerJS 进行中的房间无法迁移，所有玩家刷新后新建房间。电脑练习无需连接服务器。

## English

Choose EN in the header or invitation. Host a room, share the six-character code or link, or practise against a bot. Blind Shot and Split Summit use original rules with two capped betting rounds. The two traditional games have a 90-second clock per turn. Points have no monetary value.

The server stores names, seat credentials and match state. Hosting transfers to another online player. Rejoin on the same browser using the same nickname and code. A bot can act after 60 seconds offline if others are still playing. A running board clock can expire sooner. Empty rooms pause and expire after 24 hours. Only share the code with trusted friends.

## Development

Run `npm test` on Node 20+ and serve the root directory for practice mode. Production sockets accept the GitHub Pages origin only.

- GitHub Pages deploys the main branch. Refresh all clients after an upgrade.
- Backend uploads are separate. Use the Workers multipart scripts API with worker.js as the ES module entry and session.js, engine.js and matches.js as sibling modules. Bind ROOMS as durable_object_namespace to GameRoom. Initial migration v1 uses new_sqlite_classes with GameRoom. Omit migrations when updating existing code. Keep the deployed compatibility date and test before updating the client.
- Worker night-table has a public /health route and uses /v2/{code} for WebSockets. No API tokens are required in the frontend or repository. Room admission uses invitation codes and a 16-byte random local credential for reconnects.
