# JunAiKey Dashboard API 文件

## 📡 WebSocket API

### 連線
```
ws://localhost:8765/ws
```

### 推送格式 (Server → Client)
每 5 秒自動推送最新數據：

```json
{
  "timestamp": "14:35",
  "kpi": {
    "activeAgents": 24,
    "successRate": 97.3,
    "responseTime": 142,
    "systemLoad": 58,
    "trustScore": 0.94
  },
  "modules": [
    { "id": "perception", "load": 78 },
    { "id": "cognition", "load": 65 }
    // ... 12 modules
  ]
}
```

## 🌐 HTTP API

### GET /api/dashboard
取得當前儀表板數據

**回應範例：**
```json
{
  "timestamp": "14:35",
  "kpi": {
    "activeAgents": 24,
    "successRate": 97.3,
    "responseTime": 142,
    "systemLoad": 58,
    "trustScore": 0.94
  },
  "modules": [...]
}
```

### GET /api/modules/:id
取得指定模組詳情

**參數：**
- `id`: 模組 ID (perception, cognition, action, ...)

**回應範例：**
```json
{
  "id": "perception",
  "name": "OmniPerception",
  "cnName": "萬能感知",
  "emoji": "👁️",
  "status": "active",
  "load": 78,
  "desc": "多模態感知輸入處理",
  "services": ["視覺識別", "語音轉文字", "感測器融合"],
  "metrics": {
    "tasks": 342,
    "success": 98.2,
    "avgTime": "89ms"
  }
}
```

### GET /api/history
取得歷史數據 (24 小時)

**參數：**
- `hours`: 時間範圍 (預設 24)
- `interval`: 採樣間隔 (預設 60 分鐘)

**回應範例：**
```json
{
  "dataPoints": [
    { "time": "00:00", "successRate": 96.5, "systemLoad": 45 },
    { "time": "06:00", "successRate": 97.1, "systemLoad": 52 }
  ],
  "summary": {
    "avgSuccessRate": 97.1,
    "totalTasks": 1247,
    "avgResponseTime": 138,
    "uptime": 99.9
  }
}
```

## 📊 模組狀態定義

| 狀態 | 說明 | 負載閾值 |
|------|------|----------|
| `active` | 正常運作 | < 80% |
| `warning` | 高負載警告 | 80% - 90% |
| `error` | 嚴重過載 | > 90% |
| `offline` | 離線/維護中 | 0% |

## 🔧 後端伺服器設定

### 環境變數
```bash
PORT=8765
WS_INTERVAL=5000  # WebSocket 推送間隔 (ms)
MOCK_DATA=true    # 使用模擬數據
```

### 啟動指令
```bash
cd backend
npm install
npm start
```

## 🎨 前端設定

### 主題切換
```javascript
// 深色模式
document.body.classList.add('dark-mode');

// 淺色模式
document.body.classList.remove('dark-mode');

// 儲存偏好
localStorage.setItem('theme', 'dark');
```

### WebSocket 重連機制
```javascript
ws.onclose = () => {
  updateConnectionStatus(false);
  setTimeout(connectWebSocket, 3000); // 3 秒後重連
};
```

---
© 2024 DingJun. All rights reserved.
