/**
 * JunAiKey Dashboard Backend - WebSocket 即時推送伺服器
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 8765;
let clients = [];

// 模擬數據生成器
function generateData() {
  const baseTime = new Date().toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit' });
  return {
    timestamp: baseTime,
    kpi: {
      activeAgents: Math.floor(Math.random() * 10) + 20,
      successRate: (96.5 + Math.random() * 2).toFixed(1),
      responseTime: Math.floor(120 + Math.random() * 40),
      systemLoad: Math.floor(45 + Math.random() * 30),
      trustScore: (0.94 + Math.random() * 0.05).toFixed(2)
    },
    modules: [
      { id: 'perception', load: Math.floor(70 + Math.random() * 15) },
      { id: 'cognition', load: Math.floor(60 + Math.random() * 15) },
      { id: 'action', load: Math.floor(35 + Math.random() * 15) },
      { id: 'emotion', load: Math.floor(85 + Math.random() * 10) },
      { id: 'learning', load: Math.floor(30 + Math.random() * 15) },
      { id: 'memory', load: Math.floor(50 + Math.random() * 15) },
      { id: 'comm', load: Math.floor(65 + Math.random() * 15) },
      { id: 'coord', load: Math.floor(90 + Math.random() * 8) },
      { id: 'adapt', load: Math.floor(20 + Math.random() * 15) },
      { id: 'create', load: Math.floor(40 + Math.random() * 15) },
      { id: 'govern', load: Math.floor(55 + Math.random() * 15) },
      { id: 'evolve', load: 0 }
    ]
  };
}

// HTTP 伺服器
const server = http.createServer((req, res) => {
  // API
  if (req.url === '/api/dashboard') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(generateData()));
    return;
  }
  
  // Static files
  let filePath = req.url === '/' ? '/frontend/index.html' : req.url;
  filePath = path.join(__dirname, '..', filePath);
  
  const ext = path.extname(filePath);
  const contentTypes = {
    '.html': 'text/html',
    '.js': 'application/javascript',
    '.css': 'text/css',
    '.json': 'application/json'
  };
  
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    res.writeHead(200, { 'Content-Type': contentTypes[ext] || 'text/plain' });
    res.end(data);
  });
});

// WebSocket 模擬（簡化版，使用 Server-Sent Events）
server.on('upgrade', (req, socket) => {
  clients.push(socket);
  socket.write('HTTP/1.1 101 Switching Protocols\r\n\r\n');
  
  const interval = setInterval(() => {
    if (socket.writable) {
      const data = JSON.stringify(generateData());
      socket.write(`\x81${Buffer.from(data, 'utf8').length.toString(16)}\r\n\r\n`);
    } else {
      clearInterval(interval);
      clients = clients.filter(c => c !== socket);
    }
  }, 5000);
  
  socket.on('close', () => {
    clearInterval(interval);
    clients = clients.filter(c => c !== socket);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('\n╔═══════════════════════════════════════════════════╗');
  console.log('║     🚀 JunAiKey Dashboard Backend 已啟動！       ║');
  console.log('╠═══════════════════════════════════════════════════╣');
  console.log(`║  📡 HTTP:    http://0.0.0.0:${PORT}`);
  console.log(`║  🔌 WebSocket: ws://0.0.0.0:${PORT}/ws`);
  console.log(`║  📊 API:     http://0.0.0.0:${PORT}/api/dashboard`);
  console.log(`║  🎨 Frontend: http://0.0.0.0:${PORT}/`);
  console.log('╚═══════════════════════════════════════════════════╝\n');
});
