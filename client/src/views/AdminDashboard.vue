<template>
  <div class="dashboard-container">
    <div class="dashboard-header">
      <div class="header-left">
        <h1>🛡️ 管理控制台</h1>
        <p class="subtitle">数据审核与管理中心</p>
      </div>
      <div class="header-right">
        <span class="auth-badge">✅ 已认证</span>
        <button class="btn btn-secondary" @click="handleLogout">
          🚪 退出登录
        </button>
      </div>
    </div>

    <div v-if="statsLoading || secretsLoading" class="loading-state">
      <div class="spinner"></div>
      <p>正在加载管理数据...</p>
    </div>

    <template v-else>
      <div class="stats-grid">
        <div class="stat-card">
          <span class="stat-icon">📊</span>
          <div class="stat-info">
            <span class="stat-label">秘密总数</span>
            <span class="stat-value">{{ stats.total || 0 }}</span>
          </div>
        </div>
        <div class="stat-card">
          <span class="stat-icon">📅</span>
          <div class="stat-info">
            <span class="stat-label">今日新增</span>
            <span class="stat-value">{{ stats.todayCount || 0 }}</span>
          </div>
        </div>
        <div class="stat-card">
          <span class="stat-icon">📆</span>
          <div class="stat-info">
            <span class="stat-label">本月新增</span>
            <span class="stat-value">{{ stats.thisMonthCount || 0 }}</span>
          </div>
        </div>
        <div class="stat-card">
          <span class="stat-icon">💚</span>
          <div class="stat-info">
            <span class="stat-label">已宽恕</span>
            <span class="stat-value">{{ stats.statusStats?.['已宽恕'] || 0 }}</span>
          </div>
        </div>
      </div>

      <div class="secrets-section card">
        <div class="section-header">
          <h2>📋 秘密列表</h2>
          <div class="section-actions">
            <span class="count-badge">共 {{ secrets.length }} 条</span>
            <button class="btn btn-primary" @click="loadSecrets" :disabled="secretsLoading">
              🔄 刷新
            </button>
          </div>
        </div>

        <div v-if="!secrets.length" class="empty-state">
          <span class="empty-icon">📭</span>
          <p>暂无数据</p>
        </div>

        <div v-else class="secrets-list">
          <div
            v-for="(secret, index) in secrets"
            :key="secret.id"
            class="secret-item"
            :class="{ deleting: deletingId === secret.id }"
          >
            <div class="secret-header">
              <span class="secret-index">#{{ index + 1 }}</span>
              <span class="status-badge">{{ secret.status }}</span>
              <span class="secret-date">{{ formatDate(secret.createdAt) }}</span>
            </div>
            <div class="secret-body">
              <p class="secret-text">{{ secret.content }}</p>
            </div>
            <div class="secret-footer">
              <span class="secret-id">ID: {{ secret.id.slice(0, 8) }}...</span>
              <button
                class="btn btn-danger delete-btn"
                @click="handleDelete(secret)"
                :disabled="deletingId === secret.id"
              >
                <span v-if="deletingId === secret.id">删除中...</span>
                <span v-else>🗑️ 删除</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="back-link">
        <router-link to="/" class="link-btn">
          ← 返回用户端首页
        </router-link>
      </div>
    </template>

    <div v-if="deleteConfirm.visible" class="modal-overlay" @click.self="deleteConfirm.visible = false">
      <div class="modal">
        <div class="modal-icon">⚠️</div>
        <h3>确认删除</h3>
        <p>确定要删除这条秘密吗？此操作不可撤销。</p>
        <div class="modal-actions">
          <button class="btn btn-secondary" @click="deleteConfirm.visible = false">
            取消
          </button>
          <button class="btn btn-danger" @click="confirmDelete">
            确认删除
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { auth } from '../main.js'

const router = useRouter()

const statsLoading = ref(true)
const secretsLoading = ref(true)
const stats = ref({})
const secrets = ref([])
const deletingId = ref(null)

const deleteConfirm = reactive({
  visible: false,
  secret: null
})

async function loadStats() {
  statsLoading.value = true
  try {
    const data = await auth.request('/api/admin/stats')
    if (data.authenticated && data.success) {
      stats.value = data.data
    } else if (!data.authenticated) {
      auth.clearToken()
      router.push('/admin/login')
    }
  } catch (err) {
    console.error('加载统计数据出错:', err)
  } finally {
    statsLoading.value = false
  }
}

async function loadSecrets() {
  secretsLoading.value = true
  try {
    const data = await auth.request('/api/admin/secrets')
    if (data.authenticated && data.success) {
      secrets.value = data.data
    } else if (!data.authenticated) {
      auth.clearToken()
      router.push('/admin/login')
    }
  } catch (err) {
    console.error('加载秘密列表出错:', err)
  } finally {
    secretsLoading.value = false
  }
}

function formatDate(isoString) {
  const d = new Date(isoString)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const h = String(d.getHours()).padStart(2, '0')
  const min = String(d.getMinutes()).padStart(2, '0')
  return `${y}-${m}-${day} ${h}:${min}`
}

function handleDelete(secret) {
  deleteConfirm.secret = secret
  deleteConfirm.visible = true
}

async function confirmDelete() {
  if (!deleteConfirm.secret) return
  const id = deleteConfirm.secret.id
  deleteConfirm.visible = false
  deletingId.value = id

  try {
    const data = await auth.request(`/api/admin/secrets/${id}`, {
      method: 'DELETE'
    })
    if (data.authenticated && data.success) {
      secrets.value = secrets.value.filter(s => s.id !== id)
      if (stats.value.total) stats.value.total--
      if (stats.value.statusStats && deleteConfirm.secret.status in stats.value.statusStats) {
        stats.value.statusStats[deleteConfirm.secret.status]--
      }
    } else if (!data.authenticated) {
      auth.clearToken()
      router.push('/admin/login')
    } else {
      alert(data.message || '删除失败')
    }
  } catch (err) {
    console.error('删除出错:', err)
    alert('删除失败，请稍后重试')
  } finally {
    deletingId.value = null
    deleteConfirm.secret = null
  }
}

async function handleLogout() {
  try {
    await auth.request('/api/admin/logout', { method: 'POST' })
  } catch (err) {
    console.error('退出登录出错:', err)
  }
  auth.clearToken()
  router.push('/')
}

onMounted(() => {
  loadStats()
  loadSecrets()
})
</script>

<style scoped>
.dashboard-container {
  width: 100%;
  max-width: 960px;
  margin: 0 auto;
}

.dashboard-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 30px;
  flex-wrap: wrap;
  gap: 20px;
}

.header-left h1 {
  font-size: 28px;
  color: #fff;
  margin: 0 0 6px 0;
}

.subtitle {
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
  margin: 0;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 15px;
}

.auth-badge {
  background: linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%);
  color: #2d5a4a;
  padding: 8px 16px;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 500;
}

.loading-state {
  text-align: center;
  padding: 80px 20px;
  color: rgba(255, 255, 255, 0.8);
}

.spinner {
  width: 48px;
  height: 48px;
  border: 4px solid rgba(102, 126, 234, 0.3);
  border-top-color: #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 20px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 20px;
  margin-bottom: 30px;
}

.stat-card {
  background: rgba(255, 255, 255, 0.95);
  border-radius: 16px;
  padding: 24px;
  display: flex;
  align-items: center;
  gap: 18px;
  animation: fadeInUp 0.5s ease;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
}

.stat-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.15);
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.stat-icon {
  font-size: 42px;
}

.stat-info {
  display: flex;
  flex-direction: column;
}

.stat-label {
  color: #888;
  font-size: 13px;
  margin-bottom: 4px;
}

.stat-value {
  color: #333;
  font-size: 28px;
  font-weight: 700;
}

.secrets-section {
  margin-bottom: 30px;
  overflow: hidden;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 25px;
  border-bottom: 1px solid #eee;
  flex-wrap: wrap;
  gap: 15px;
}

.section-header h2 {
  margin: 0;
  font-size: 20px;
  color: #333;
}

.section-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.count-badge {
  background: #f0f0f0;
  color: #666;
  padding: 6px 14px;
  border-radius: 20px;
  font-size: 13px;
}

.empty-state {
  text-align: center;
  padding: 60px 20px;
}

.empty-icon {
  font-size: 64px;
  display: block;
  margin-bottom: 16px;
  opacity: 0.5;
}

.empty-state p {
  color: #999;
  margin: 0;
}

.secrets-list {
  padding: 10px 25px 25px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  max-height: 600px;
  overflow-y: auto;
}

.secret-item {
  background: #fafafa;
  border-radius: 14px;
  padding: 18px 20px;
  border: 1px solid #eee;
  transition: all 0.3s ease;
}

.secret-item.deleting {
  opacity: 0.5;
  pointer-events: none;
}

.secret-item:hover {
  border-color: #667eea;
  background: #fff;
}

.secret-header {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}

.secret-index {
  background: #667eea;
  color: white;
  font-size: 12px;
  font-weight: 600;
  padding: 3px 10px;
  border-radius: 10px;
}

.status-badge {
  background: linear-gradient(135deg, #84fab0 0%, #8fd3f4 100%);
  color: #2d5a4a;
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 500;
}

.secret-date {
  color: #999;
  font-size: 12px;
  margin-left: auto;
}

.secret-body {
  margin-bottom: 14px;
}

.secret-text {
  color: #333;
  font-size: 15px;
  line-height: 1.8;
  margin: 0;
  white-space: pre-wrap;
  word-break: break-word;
}

.secret-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 12px;
  border-top: 1px dashed #e0e0e0;
}

.secret-id {
  color: #bbb;
  font-size: 12px;
  font-family: monospace;
}

.delete-btn {
  padding: 6px 16px;
  font-size: 13px;
}

.back-link {
  text-align: center;
  padding: 20px;
}

.link-btn {
  color: rgba(255, 255, 255, 0.85);
  text-decoration: none;
  font-size: 14px;
  transition: color 0.3s ease;
}

.link-btn:hover {
  color: white;
  text-decoration: underline;
}

.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 1000;
  animation: fadeIn 0.2s ease;
  padding: 20px;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.modal {
  background: white;
  border-radius: 20px;
  padding: 36px 32px;
  max-width: 420px;
  width: 100%;
  text-align: center;
  animation: slideDown 0.3s ease;
}

@keyframes slideDown {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.modal-icon {
  font-size: 56px;
  display: block;
  margin-bottom: 16px;
}

.modal h3 {
  color: #333;
  margin: 0 0 12px 0;
  font-size: 22px;
}

.modal p {
  color: #666;
  margin: 0 0 28px 0;
  line-height: 1.6;
}

.modal-actions {
  display: flex;
  gap: 14px;
  justify-content: center;
}

.modal-actions .btn {
  min-width: 110px;
}
</style>
