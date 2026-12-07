# JunAiKey Dashboard 開發者指南

## 🚀 快速開始

### 環境需求
- Node.js 18+
- npm 9+
- 現代瀏覽器 (Chrome, Safari, Firefox)

### 安裝
```bash
# Clone 倉庫
git clone git@github.com:DingJun1028/JunAiKey-Dashboard.git
cd JunAiKey-Dashboard

# 安裝後端依賴
cd backend
npm install

# 啟動伺服器
npm start
```

開啟瀏覽器訪問 `http://localhost:8765`

## 📁 專案結構

```
JunAiKey-Dashboard/
├── frontend/
│   └── index.html          # 主儀表板 (單頁應用)
├── backend/
│   ├── server.js           # Express + WebSocket 伺服器
│   └── package.json        # Node.js 依賴
├── docs/
│   ├── API.md              # API 文件
│   ├── DEVELOPER_GUIDE.md  # 開發者指南
│   ├── OMNIMODULES.md      # 模組功能定義
│   └── BUILD_REPORT.md     # 建置報告
├── .github/workflows/
│   └── deploy.yml          # GitHub Actions CI/CD
├── README.md               # 專案說明
├── CHANGELOG.md            # 版本變更記錄
└── .gitignore              # Git 忽略規則
```

## 🎨 前端架構

### 技術棧
- **HTML5** - 語義化標記
- **Tailwind CSS** - Utility-first CSS
- **Chart.js** - 數據可視化
- **Font Awesome** - 圖標系統
- **Vanilla JavaScript** - 無框架，輕量化

### 核心組件

#### 1. 導航系統
```javascript
function switchTab(tabName) {
  // 切換儀表板/模組/歷史頁籤
}
```

#### 2. 模組渲染
```javascript
function renderModules() {
  // 動態生成 12 大模組卡片
}
```

#### 3. WebSocket 連線
```javascript
function connectWebSocket() {
  // 建立即時推送連線
  // 自動重連機制
}
```

#### 4. 深色模式
```javascript
function setupThemeToggle() {
  // 一鍵切換主題
  // localStorage 記憶偏好
}
```

### 自訂樣式

#### CSS 變數
```css
:root {
  --color-bg: #FFFFFF;
  --color-surface: #F8F9FA;
  --color-border: #E5E7EB;
  --color-text: #111827;
  --color-primary: #0A84FF;
  --color-success: #34C759;
  --color-warning: #FF9500;
  --color-error: #FF3B30;
}

body.dark-mode {
  --color-bg: #0F172A;
  --color-surface: #1E293B;
  /* ... */
}
```

#### 漸層動畫
```css
.progress-fill {
  background: linear-gradient(90deg, #3B82F6, #2563EB);
  transition: width 0.6s cubic-bezier(0.4, 0, 0.2, 1);
}
```

## 🔌 後端架構

### 技術棧
- **Node.js** - JavaScript 運行時
- **Express** - HTTP 伺服器
- **WebSocket** - 即時雙向通訊
- **原生模組** - 無需額外依賴

### 核心功能

#### 1. HTTP 伺服器
```javascript
const server = http.createServer((req, res) => {
  // 靜態檔案服務
  // API 路由
});
```

#### 2. WebSocket 推送
```javascript
server.on('upgrade', (req, socket) => {
  clients.push(socket);
  
  const interval = setInterval(() => {
    const data = JSON.stringify(generateData());
    socket.write(data);
  }, 5000);
});
```

#### 3. 數據生成器
```javascript
function generateData() {
  return {
    kpi: { /* KPI 數據 */ },
    modules: [ /* 模組狀態 */ ]
  };
}
```

## 🧪 測試

### 手動測試清單
- [ ] 深色模式切換
- [ ] 頁籤導航
- [ ] 模組詳情彈窗
- [ ] WebSocket 連線狀態
- [ ] 響應式設計 (手機/平板/桌面)
- [ ] Chart.js 圖表渲染
- [ ] 活動日誌滾動

### 自動化測試 (待實作)
```bash
npm test
```

## 📦 部署

### GitHub Pages (前端)
```bash
git checkout gh-pages
cp frontend/index.html index.html
git add index.html
git commit -m "deploy: xxx"
git push origin gh-pages
```

### 雲端後端選項

#### Vercel
```bash
vercel deploy --prod
```

#### Railway
```bash
railway up
```

#### Docker
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY backend/package*.json ./
RUN npm install --production
COPY backend/ ./
EXPOSE 8765
CMD ["node", "server.js"]
```

## 🔧 擴充指南

### 新增模組
1. 在 `modules` 陣列新增物件
2. 定義 `id`, `name`, `cnName`, `emoji`, `status`, `load`
3. 更新 `renderModules()` 和 `showModuleDetail()`

### 新增 KPI
1. 在 HTML 新增卡片元素
2. 在 `updateDashboard()` 更新數值
3. 在 CSS 定義樣式變數

### 整合真實數據
替換 `simulateRealTimeData()` 為 API 呼叫：
```javascript
async function fetchRealData() {
  const res = await fetch('/api/dashboard');
  const data = await res.json();
  updateDashboard(data);
}
```

## 🐛 除錯技巧

### 瀏覽器開發者工具
```javascript
// 檢查 WebSocket 狀態
console.log(ws.readyState);

// 監聽數據推送
ws.onmessage = (e) => console.log(JSON.parse(e.data));

// 檢查 localStorage
console.log(localStorage.getItem('theme'));
```

### 後端日誌
```javascript
console.log(`[${new Date().toISOString()}] Client connected`);
```

## 📚 參考資源

- [Tailwind CSS 文檔](https://tailwindcss.com/docs)
- [Chart.js 文檔](https://www.chartjs.org/docs)
- [Font Awesome 圖標](https://fontawesome.com/icons)
- [MDN Web 標準](https://developer.mozilla.org/)

---
© 2024 DingJun. Built with ❤️
