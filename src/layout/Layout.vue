<template>
  <el-container class="layout">
    <el-header class="header">
      <div class="header-left">
        <el-icon class="logo" :size="22"><OfficeBuilding /></el-icon>
        <div class="title">企业HR智能助手</div>
        <el-button class="collapse-btn" text @click="collapsed = !collapsed">
          <el-icon :size="18">
            <component :is="collapsed ? Expand : Fold" />
          </el-icon>
        </el-button>
      </div>

      <div class="header-right">
        <el-dropdown trigger="click">
          <div class="user">
            <el-avatar :size="32" :src="avatarUrl">{{ username.slice(0, 1).toUpperCase() }}</el-avatar>
            <span class="username">{{ username }}</span>
            <el-icon class="caret"><ArrowDown /></el-icon>
          </div>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item @click="toProfile">个人信息</el-dropdown-item>
              <el-dropdown-item divided @click="onLogout">退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </el-header>

    <el-container class="body">
      <el-aside class="aside" :width="collapsed ? '64px' : '200px'">
        <el-menu
          class="menu"
          router
          :collapse="collapsed"
          :collapse-transition="false"
          :default-active="activePath"
        >
          <el-menu-item index="/dashboard">
            <el-icon><House /></el-icon>
            <template #title>工作台</template>
          </el-menu-item>
          <el-menu-item index="/position">
            <el-icon><OfficeBuilding /></el-icon>
            <template #title>岗位管理</template>
          </el-menu-item>
          <el-menu-item index="/resume">
            <el-icon><Document /></el-icon>
            <template #title>简历管理</template>
          </el-menu-item>
          <el-menu-item index="/screening">
            <el-icon><Search /></el-icon>
            <template #title>智能筛选</template>
          </el-menu-item>
          <el-menu-item index="/question">
            <el-icon><QuestionFilled /></el-icon>
            <template #title>面试题生成</template>
          </el-menu-item>
          <el-menu-item index="/recording">
            <el-icon><Microphone /></el-icon>
            <template #title>录音管理</template>
          </el-menu-item>
          <el-menu-item index="/evaluation">
            <el-icon><Star /></el-icon>
            <template #title>面试评价</template>
          </el-menu-item>
          <el-menu-item index="/comparison">
            <el-icon><ScaleToOriginal /></el-icon>
            <template #title>候选人对比</template>
          </el-menu-item>
        </el-menu>
      </el-aside>

      <el-main class="main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import {
  ArrowDown,
  Document,
  Expand,
  Fold,
  House,
  Microphone,
  OfficeBuilding,
  QuestionFilled,
  ScaleToOriginal,
  Search,
  Star,
} from '@element-plus/icons-vue'

import { logoutApi } from '../api/system'
import { clearToken, getRememberUsername } from '../utils/auth'

const router = useRouter()
const route = useRoute()

const collapsed = ref(false)
const { username: savedUsername } = getRememberUsername()
const username = ref(savedUsername || 'Admin')
const avatarUrl = ref('')

const activePath = computed(() => route.path)

function toProfile() {
  // 暂无个人信息页，后续可完善
  router.push('/dashboard')
}

async function onLogout() {
  await ElMessageBox.confirm('确认退出登录吗？', '提示', {
    type: 'warning',
    confirmButtonText: '退出',
    cancelButtonText: '取消',
  })
  try {
    await logoutApi()
  } catch {
    // 忽略后端登出失败，仍然清理本地登录态
  } finally {
    clearToken()
    await router.replace('/login')
  }
}
</script>

<style scoped>
.layout {
  height: 100%;
}

.header {
  height: 60px;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.06);
  padding: 0 16px;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.logo {
  color: #409eff;
}

.title {
  font-size: 16px;
  font-weight: 700;
  color: #303133;
  white-space: nowrap;
}

.collapse-btn {
  margin-left: 4px;
}

.header-right {
  display: flex;
  align-items: center;
}

.user {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
  user-select: none;
}

.username {
  color: #303133;
  font-size: 14px;
}

.caret {
  color: #909399;
}

.body {
  height: calc(100% - 60px);
}

.aside {
  background: #001529;
}

.menu {
  border-right: none;
  height: 100%;
  background: #001529;
}

.menu :deep(.el-menu-item) {
  color: rgba(255, 255, 255, 0.85);
}

.menu :deep(.el-menu-item.is-active) {
  background: rgba(64, 158, 255, 0.18);
  color: #fff;
}

.menu :deep(.el-menu-item:hover) {
  background: rgba(255, 255, 255, 0.08);
}

.main {
  background: #f5f7fa;
  padding: 16px;
}
</style>

