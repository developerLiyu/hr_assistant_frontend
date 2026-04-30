<template>
  <el-card class="wrap">
    <div class="title">{{ title }}</div>
    <div class="desc">该功能正在开发中。</div>
  </el-card>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

const route = useRoute()
const title = computed(() => (route.meta?.title as string) || (route.name as string) || '页面')
</script>

<style scoped>
.wrap {
  border-radius: 8px;
}
.title {
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}
.desc {
  margin-top: 8px;
  color: #606266;
}
</style>

