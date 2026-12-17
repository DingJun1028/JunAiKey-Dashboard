# JunAiKey Dashboard 萬能系統儀表板 🚀

即時監控 12 大 OmniModule 的儀表板，支援 WebSocket 即時推送與深色模式。

## ✨ 功能特性

- 📊 **即時 KPI 監控**：活躍代理、任務成功率、回應時間、系統負載
- 🔌 **WebSocket 推送**：每 5 秒自動更新數據
- 🌓 **深色模式**：一鍵切換，localStorage 記憶偏好
- 📱 **響應式設計**：完美適配手機、平板、桌面
- 👁️ **12 大模組監控**：OmniPerception ~ OmniEvolve
- 📈 **數據可視化**：Chart.js 趨勢圖表
- ⚡ **輕量化**：純 HTML + JS，無需構建
- 🤖 **AI Chat**：`frontend/ai-chat.html`（共用 `@junaikey/meta-model` 套件，見 `packages/meta-model/`，正典於 junaikey 倉庫）

## 🚀 快速啟動

```bash
cd backend
npm install
node server.js
```

開啟瀏覽器訪問 `http://localhost:8765`

## 📚 文檔

- [OMNIMODULES.md](docs/OMNIMODULES.md) - 12 大模組功能定義
- [BUILD_REPORT.md](docs/BUILD_REPORT.md) - 建置報告與優化歷程
- [API.md](docs/API.md) - API 文件
- [DEVELOPER_GUIDE.md](docs/DEVELOPER_GUIDE.md) - 開發者指南
- [TUTORIAL.md](docs/TUTORIAL.md) - 教學
- [CHANGELOG.md](CHANGELOG.md) - 變更紀錄

## 🛠️ 技術棧

- **Frontend**: HTML5, Tailwind CSS, Chart.js
- **Backend**: Node.js, Express, WebSocket
- **Deploy**: GitHub Pages（來源分支為 `gh-pages`；`main` 不含 Pages 部署 workflow，2026-12-13 已移除永遠被 github-pages 環境規則拒絕的部署流程）

## 🌐 Live Demo

https://DingJun1028.github.io/JunAiKey-Dashboard/

---

© 2026 DingJun. Built with ❤️ for JunAiKey
