import { createApp } from 'vue'
import { createRouter, createWebHashHistory } from 'vue-router'
import App from './App.vue'
import Home from './views/Home.vue'
import Confess from './views/Confess.vue'
import AdminLogin from './views/AdminLogin.vue'
import AdminDashboard from './views/AdminDashboard.vue'
import './style.css'

const TOKEN_KEY = 'admin_token'
const EXPIRES_KEY = 'admin_expires'

export const auth = {
  getToken() {
    return localStorage.getItem(TOKEN_KEY)
  },
  setToken(token, expiresIn) {
    localStorage.setItem(TOKEN_KEY, token)
    const expiresAt = Date.now() + expiresIn * 1000
    localStorage.setItem(EXPIRES_KEY, expiresAt.toString())
  },
  clearToken() {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(EXPIRES_KEY)
  },
  isAuthenticated() {
    const token = this.getToken()
    const expiresStr = localStorage.getItem(EXPIRES_KEY)
    if (!token || !expiresStr) return false
    const expiresAt = parseInt(expiresStr, 10)
    if (Date.now() >= expiresAt) {
      this.clearToken()
      return false
    }
    return true
  },
  async request(url, options = {}) {
    const headers = options.headers || {}
    if (this.isAuthenticated()) {
      headers['Authorization'] = 'Bearer ' + this.getToken()
    }
    const res = await fetch(url, { ...options, headers })
    return res.json()
  }
}

const routes = [
  { path: '/', component: Home },
  { path: '/confess', component: Confess },
  { path: '/admin/login', component: AdminLogin, meta: { admin: true, noAuth: true } },
  { path: '/admin/dashboard', component: AdminDashboard, meta: { admin: true, requiresAuth: true } }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  if (to.meta.requiresAuth) {
    if (auth.isAuthenticated()) {
      next()
    } else {
      next('/admin/login')
    }
  } else if (to.meta.noAuth && auth.isAuthenticated() && to.path === '/admin/login') {
    next('/admin/dashboard')
  } else {
    next()
  }
})

const app = createApp(App)
app.config.globalProperties.$auth = auth
app.use(router)
app.mount('#app')
