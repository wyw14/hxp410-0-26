const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { v4: uuidv4 } = require('uuid');

const app = express();
const PORT = 41126;

const DATA_DIR = path.join(__dirname, 'data');
const SECRETS_FILE = path.join(DATA_DIR, 'secrets.json');

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin2026';
const TOKEN_TTL_MS = 30 * 60 * 1000;
const activeTokens = new Map();

if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

if (!fs.existsSync(SECRETS_FILE)) {
  fs.writeFileSync(SECRETS_FILE, JSON.stringify([]));
}

app.use(cors());
app.use(express.json());

function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

function cleanExpiredTokens() {
  const now = Date.now();
  for (const [token, data] of activeTokens.entries()) {
    if (data.expiresAt < now) {
      activeTokens.delete(token);
    }
  }
}

setInterval(cleanExpiredTokens, 60 * 1000);

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.json({ authenticated: false, data: [], message: '需要管理员权限' });
  }
  const token = authHeader.substring(7);
  cleanExpiredTokens();
  const tokenData = activeTokens.get(token);
  if (!tokenData || tokenData.expiresAt < Date.now()) {
    activeTokens.delete(token);
    return res.json({ authenticated: false, data: [], message: '登录已过期，请重新登录' });
  }
  tokenData.expiresAt = Date.now() + TOKEN_TTL_MS;
  req.adminToken = token;
  next();
}

function readSecrets() {
  const data = fs.readFileSync(SECRETS_FILE, 'utf8');
  return JSON.parse(data);
}

function writeSecrets(secrets) {
  fs.writeFileSync(SECRETS_FILE, JSON.stringify(secrets, null, 2));
}

app.post('/api/secrets', (req, res) => {
  try {
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: '秘密内容不能为空' });
    }

    const secrets = readSecrets();
    const newSecret = {
      id: uuidv4(),
      content: content.trim(),
      status: '已宽恕',
      createdAt: new Date().toISOString()
    };

    secrets.push(newSecret);
    writeSecrets(secrets);

    res.json({
      success: true,
      message: '你的秘密已被宽恕',
      secret: newSecret
    });
  } catch (error) {
    console.error('保存秘密时出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.get('/api/secrets/random', (req, res) => {
  try {
    const secrets = readSecrets();
    const forgivenSecrets = secrets.filter(s => s.status === '已宽恕');

    if (forgivenSecrets.length === 0) {
      return res.json({
        hasSecret: false,
        message: '还没有被宽恕的秘密，成为第一个分享的人吧'
      });
    }

    const randomIndex = Math.floor(Math.random() * forgivenSecrets.length);
    const randomSecret = forgivenSecrets[randomIndex];

    res.json({
      hasSecret: true,
      secret: {
        id: randomSecret.id,
        content: randomSecret.content,
        status: randomSecret.status
      }
    });
  } catch (error) {
    console.error('获取随机秘密时出错:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.post('/api/admin/login', (req, res) => {
  try {
    const { password } = req.body;
    if (!password) {
      return res.status(400).json({ success: false, message: '请输入管理员口令' });
    }
    if (password !== ADMIN_PASSWORD) {
      return res.status(401).json({ success: false, message: '口令错误' });
    }
    const token = generateToken();
    const expiresAt = Date.now() + TOKEN_TTL_MS;
    activeTokens.set(token, { expiresAt, createdAt: Date.now() });
    res.json({
      success: true,
      message: '登录成功',
      token,
      expiresAt: new Date(expiresAt).toISOString(),
      expiresIn: TOKEN_TTL_MS / 1000
    });
  } catch (error) {
    console.error('管理员登录出错:', error);
    res.status(500).json({ success: false, message: '服务器内部错误' });
  }
});

app.get('/api/admin/secrets', authMiddleware, (req, res) => {
  try {
    const secrets = readSecrets();
    const sortedSecrets = [...secrets].sort((a, b) =>
      new Date(b.createdAt) - new Date(a.createdAt)
    );
    res.json({
      authenticated: true,
      success: true,
      data: sortedSecrets,
      total: sortedSecrets.length
    });
  } catch (error) {
    console.error('获取管理秘密列表出错:', error);
    res.json({ authenticated: true, success: false, data: [], message: '服务器内部错误' });
  }
});

app.get('/api/admin/stats', authMiddleware, (req, res) => {
  try {
    const secrets = readSecrets();
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayCount = secrets.filter(s => new Date(s.createdAt) >= today).length;
    const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const thisMonthCount = secrets.filter(s => new Date(s.createdAt) >= thisMonthStart).length;
    const statusStats = {};
    secrets.forEach(s => {
      statusStats[s.status] = (statusStats[s.status] || 0) + 1;
    });
    res.json({
      authenticated: true,
      success: true,
      data: {
        total: secrets.length,
        todayCount,
        thisMonthCount,
        statusStats
      }
    });
  } catch (error) {
    console.error('获取统计数据出错:', error);
    res.json({ authenticated: true, success: false, data: {}, message: '服务器内部错误' });
  }
});

app.delete('/api/admin/secrets/:id', authMiddleware, (req, res) => {
  try {
    const { id } = req.params;
    const secrets = readSecrets();
    const index = secrets.findIndex(s => s.id === id);
    if (index === -1) {
      return res.json({
        authenticated: true,
        success: false,
        message: '未找到该记录'
      });
    }
    const deleted = secrets.splice(index, 1)[0];
    writeSecrets(secrets);
    res.json({
      authenticated: true,
      success: true,
      message: '删除成功',
      deletedId: deleted.id
    });
  } catch (error) {
    console.error('删除秘密出错:', error);
    res.json({ authenticated: true, success: false, message: '服务器内部错误' });
  }
});

app.post('/api/admin/logout', authMiddleware, (req, res) => {
  try {
    const token = req.adminToken;
    activeTokens.delete(token);
    res.json({ success: true, message: '已退出登录' });
  } catch (error) {
    console.error('退出登录出错:', error);
    res.status(500).json({ success: false, message: '服务器内部错误' });
  }
});

app.listen(PORT, () => {
  console.log(`忏悔室后端服务运行在 http://localhost:${PORT}`);
  console.log(`管理员默认口令: ${ADMIN_PASSWORD}`);
});
