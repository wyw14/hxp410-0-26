<template>
  <div class="login-container">
    <div class="card login-card">
      <div class="card-header">
        <span class="lock-icon">🔐</span>
        <h2>管理员门禁</h2>
        <p class="subtitle">请输入管理员口令以进入后台</p>
      </div>

      <div class="form-group">
        <input
          :type="showPassword ? 'text' : 'password'"
          v-model="password"
          class="password-input"
          placeholder="请输入管理员口令"
          :disabled="submitting"
          @keyup.enter="handleLogin"
          ref="passwordInput"
        />
        <button
          type="button"
          class="toggle-password"
          @click="showPassword = !showPassword"
          :disabled="submitting"
        >
          {{ showPassword ? '🙈' : '👁️' }}
        </button>
      </div>

      <div v-if="error" class="error-message">
        {{ error }}
      </div>

      <div class="form-actions">
        <button
          class="btn btn-primary login-btn"
          @click="handleLogin"
          :disabled="submitting || !password.trim()"
        >
          <span v-if="submitting">
            <span class="btn-spinner"></span>
            验证中...
          </span>
          <span v-else>
            🔓 进入管理后台
          </span>
        </button>
      </div>

      <div class="tips">
        <p>💡 提示：口令有效时间为 30 分钟</p>
        <p>🔒 请妥善保管管理员口令，不要泄露给他人</p>
      </div>

      <div class="back-link">
        <router-link to="/" class="link-btn">
          ← 返回首页
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { auth } from '../main.js'

const router = useRouter()
const password = ref('')
const showPassword = ref(false)
const submitting = ref(false)
const error = ref('')
const passwordInput = ref(null)

async function handleLogin() {
  if (!password.value.trim()) {
    error.value = '请输入管理员口令'
    return
  }

  submitting.value = true
  error.value = ''

  try {
    const response = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: password.value })
    })
    const data = await response.json()

    if (data.success && data.token) {
      auth.setToken(data.token, data.expiresIn)
      router.push('/admin/dashboard')
    } else {
      error.value = data.message || '登录失败，请检查口令'
      password.value = ''
    }
  } catch (err) {
    console.error('登录出错:', err)
    error.value = '无法连接到服务器，请稍后重试'
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  nextTick(() => {
    if (passwordInput.value) {
      passwordInput.value.focus()
    }
  })
})
</script>

<style scoped>
.login-container {
  width: 100%;
  max-width: 450px;
}

.login-card {
  animation: slideUp 0.6s ease;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.card-header {
  text-align: center;
  margin-bottom: 30px;
}

.lock-icon {
  font-size: 56px;
  display: block;
  margin-bottom: 15px;
  animation: pulse 2s ease infinite;
}

@keyframes pulse {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.05); }
}

.card-header h2 {
  color: #333;
  font-size: 26px;
  font-weight: 600;
  margin-bottom: 10px;
}

.subtitle {
  color: #888;
  font-size: 14px;
}

.form-group {
  position: relative;
  margin-bottom: 20px;
}

.password-input {
  width: 100%;
  padding: 18px 55px 18px 20px;
  border: 2px solid #e0e0e0;
  border-radius: 12px;
  font-size: 16px;
  font-family: inherit;
  transition: all 0.3s ease;
  background: #fafafa;
  box-sizing: border-box;
}

.password-input:focus {
  outline: none;
  border-color: #667eea;
  background: white;
  box-shadow: 0 0 0 4px rgba(102, 126, 234, 0.1);
}

.password-input:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.toggle-password {
  position: absolute;
  right: 15px;
  top: 50%;
  transform: translateY(-50%);
  background: none;
  border: none;
  font-size: 20px;
  cursor: pointer;
  padding: 5px;
  line-height: 1;
}

.toggle-password:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.error-message {
  background: #fef2f2;
  color: #dc2626;
  padding: 12px 20px;
  border-radius: 10px;
  margin-bottom: 20px;
  font-size: 14px;
  border-left: 4px solid #dc2626;
}

.form-actions {
  margin-bottom: 25px;
}

.login-btn {
  width: 100%;
  font-size: 16px;
  padding: 16px;
}

.btn-spinner {
  display: inline-block;
  width: 16px;
  height: 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: white;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
  margin-right: 8px;
  vertical-align: middle;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.tips {
  background: linear-gradient(135deg, #eff6ff 0%, #f0f9ff 100%);
  padding: 16px;
  border-radius: 12px;
  border-left: 4px solid #3b82f6;
}

.tips p {
  color: #1e40af;
  font-size: 13px;
  margin-bottom: 6px;
  line-height: 1.6;
}

.tips p:last-child {
  margin-bottom: 0;
}

.back-link {
  text-align: center;
  margin-top: 25px;
  padding-top: 20px;
  border-top: 1px solid #eee;
}

.link-btn {
  color: #667eea;
  text-decoration: none;
  font-size: 14px;
  transition: color 0.3s ease;
}

.link-btn:hover {
  color: #5568d3;
  text-decoration: underline;
}
</style>
