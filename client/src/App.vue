<template>
  <div class="app-container">
    <header class="header" :class="{ 'admin-header': isAdminRoute }">
      <div class="logo" @click="handleLogoClick">🍃 匿名忏悔室</div>
      <nav v-if="!isAdminRoute" class="nav">
        <router-link to="/" class="nav-link" :class="{ active: $route.path === '/' }">
          首页
        </router-link>
        <router-link to="/confess" class="nav-link" :class="{ active: $route.path === '/confess' }">
          倾诉秘密
        </router-link>
      </nav>
    </header>
    <main class="main" :class="{ 'admin-main': isAdminRoute }">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>
    <footer v-if="!isAdminRoute" class="footer">
      <p>每一个秘密都值得被宽恕 💜</p>
    </footer>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()

const logoClickCount = ref(0)
let logoClickTimer = null

const isAdminRoute = computed(() => {
  return route.path.startsWith('/admin')
})

function handleLogoClick() {
  if (logoClickTimer) {
    clearTimeout(logoClickTimer)
  }
  logoClickCount.value++
  if (logoClickCount.value >= 5) {
    logoClickCount.value = 0
    router.push('/admin/login')
    return
  }
  logoClickTimer = setTimeout(() => {
    logoClickCount.value = 0
  }, 1000)
}
</script>

<style scoped>
.app-container {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.header {
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(20px);
  padding: 20px 40px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid rgba(255, 255, 255, 0.2);
}

.logo {
  font-size: 24px;
  font-weight: 600;
  color: white;
}

.nav {
  display: flex;
  gap: 30px;
}

.nav-link {
  color: rgba(255, 255, 255, 0.8);
  text-decoration: none;
  font-size: 16px;
  transition: all 0.3s ease;
  padding: 8px 16px;
  border-radius: 20px;
}

.nav-link:hover {
  color: white;
  background: rgba(255, 255, 255, 0.1);
}

.nav-link.active {
  color: white;
  background: rgba(255, 255, 255, 0.2);
}

.main {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 40px 20px;
}

.footer {
  text-align: center;
  padding: 20px;
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
}

.logo {
  cursor: pointer;
  user-select: none;
  transition: transform 0.2s ease;
}

.logo:active {
  transform: scale(0.95);
}

.admin-header {
  background: rgba(0, 0, 0, 0.25);
}

.admin-main {
  align-items: flex-start;
  padding: 30px 20px;
}
</style>
