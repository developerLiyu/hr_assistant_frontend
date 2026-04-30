<template>
  <div class="dashboard">
    <el-row :gutter="16">
      <el-col :span="6" :xs="24" :sm="12" :md="6">
        <el-card class="stat-card" shadow="never">
          <div class="stat">
            <div class="icon" style="background: rgba(64, 158, 255, 0.12); color: #409eff">
              <el-icon :size="20"><OfficeBuilding /></el-icon>
            </div>
            <div class="meta">
              <div class="label">开放岗位数</div>
              <div class="value">{{ stats.positions.value }}</div>
              <div class="delta" :class="deltaClass(stats.positions.delta)">
                {{ formatDelta(stats.positions.delta) }}
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="6" :xs="24" :sm="12" :md="6">
        <el-card class="stat-card" shadow="never">
          <div class="stat">
            <div class="icon" style="background: rgba(103, 194, 58, 0.12); color: #67c23a">
              <el-icon :size="20"><Document /></el-icon>
            </div>
            <div class="meta">
              <div class="label">简历总数</div>
              <div class="value">{{ stats.resumes.value }}</div>
              <div class="delta" :class="deltaClass(stats.resumes.delta)">
                {{ formatDelta(stats.resumes.delta) }}
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="6" :xs="24" :sm="12" :md="6">
        <el-card class="stat-card" shadow="never">
          <div class="stat">
            <div class="icon" style="background: rgba(230, 162, 60, 0.14); color: #e6a23c">
              <el-icon :size="20"><Search /></el-icon>
            </div>
            <div class="meta">
              <div class="label">待筛选简历</div>
              <div class="value">{{ stats.pending.value }}</div>
              <div class="delta" :class="deltaClass(stats.pending.delta)">
                {{ formatDelta(stats.pending.delta) }}
              </div>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="6" :xs="24" :sm="12" :md="6">
        <el-card class="stat-card" shadow="never">
          <div class="stat">
            <div class="icon" style="background: rgba(144, 147, 153, 0.12); color: #7c3aed">
              <el-icon :size="20"><UserFilled /></el-icon>
            </div>
            <div class="meta">
              <div class="label">面试中候选人</div>
              <div class="value">{{ stats.interviewing.value }}</div>
              <div class="delta" :class="deltaClass(stats.interviewing.delta)">
                {{ formatDelta(stats.interviewing.delta) }}
              </div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16" class="mid">
      <el-col :span="12" :xs="24" :md="12">
        <el-card class="card" shadow="never">
          <template #header>
            <div class="card-title">待办事项</div>
          </template>

          <el-scrollbar max-height="280px">
            <div class="todo">
              <div
                v-for="item in todos"
                :key="item.id"
                class="todo-item"
                @click="onTodoClick(item)"
              >
                <div class="todo-left">
                  <el-tag size="small" :type="item.type">{{ item.tag }}</el-tag>
                  <span class="todo-text">{{ item.text }}</span>
                </div>
                <div class="todo-right">{{ item.time }}</div>
              </div>
            </div>
          </el-scrollbar>
        </el-card>
      </el-col>

      <el-col :span="12" :xs="24" :md="12">
        <el-card class="card" shadow="never">
          <template #header>
            <div class="card-title">最近面试安排</div>
          </template>

          <el-timeline>
            <el-timeline-item
              v-for="it in interviews"
              :key="it.id"
              :timestamp="it.timestamp"
              placement="top"
              :type="it.type"
            >
              <div class="tl-title">{{ it.name }}</div>
              <div class="tl-desc">{{ it.desc }}</div>
            </el-timeline-item>
          </el-timeline>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16">
      <el-col :span="24">
        <el-card class="card" shadow="never">
          <template #header>
            <div class="card-title">最近动态</div>
          </template>

          <el-timeline>
            <el-timeline-item
              v-for="it in activities"
              :key="it.id"
              :timestamp="it.time"
              placement="top"
            >
              <div class="tl-title">{{ it.title }}</div>
              <div class="tl-desc">{{ it.detail }}</div>
            </el-timeline-item>
          </el-timeline>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { Document, OfficeBuilding, Search, UserFilled } from '@element-plus/icons-vue'

type Delta = number

const stats = reactive({
  positions: { value: 12, delta: 8 as Delta },
  resumes: { value: 326, delta: 12 as Delta },
  pending: { value: 47, delta: -3 as Delta },
  interviewing: { value: 9, delta: 5 as Delta },
})

const todos = reactive([
  { id: 1, tag: '简历', type: 'warning', text: '处理待筛选简历（47份）', time: '今天' },
  { id: 2, tag: '岗位', type: 'primary', text: '发布“前端工程师”岗位', time: '今天' },
  { id: 3, tag: '面试', type: 'success', text: '确认三位候选人的面试时间', time: '明天' },
  { id: 4, tag: '报告', type: 'info', text: '查看本周招聘数据报表', time: '本周' },
])

const interviews = reactive([
  { id: 1, timestamp: '09:30', name: '张三 - 前端工程师', desc: '一面｜线上｜30分钟', type: 'primary' },
  { id: 2, timestamp: '14:00', name: '李四 - Java工程师', desc: '二面｜线下｜45分钟', type: 'success' },
  { id: 3, timestamp: '16:30', name: '王五 - 产品经理', desc: '一面｜线上｜30分钟', type: 'warning' },
])

const activities = reactive([
  { id: 1, time: '10分钟前', title: '完成筛选', detail: '已将 10 份简历标记为“初筛通过”。' },
  { id: 2, time: '1小时前', title: '新增岗位', detail: '新增岗位：数据分析师（北京）。' },
  { id: 3, time: '今天 09:12', title: '生成面试题', detail: '为“前端工程师”生成了 20 道面试题。' },
])

function deltaClass(delta: number) {
  return delta >= 0 ? 'up' : 'down'
}

function formatDelta(delta: number) {
  return `${delta >= 0 ? '+' : ''}${delta}%`
}

function onTodoClick(item: { text: string }) {
  ElMessage.info(item.text)
}
</script>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.stat-card {
  border-radius: 8px;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.06);
}

.stat {
  display: flex;
  align-items: center;
  gap: 12px;
}

.icon {
  width: 40px;
  height: 40px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
}

.meta {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.label {
  font-size: 13px;
  color: #909399;
}

.value {
  font-size: 24px;
  font-weight: 700;
  color: #303133;
  line-height: 1.1;
}

.delta {
  font-size: 12px;
}

.delta.up {
  color: #67c23a;
}

.delta.down {
  color: #f56c6c;
}

.mid {
  margin-top: 0;
}

.card {
  border-radius: 8px;
}

.card-title {
  font-weight: 700;
  color: #303133;
}

.todo {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.todo-item {
  padding: 10px 12px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  transition: background 0.2s ease;
}

.todo-item:hover {
  background: #f5f7fa;
}

.todo-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.todo-text {
  color: #303133;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.todo-right {
  color: #909399;
  font-size: 12px;
  flex: 0 0 auto;
  margin-left: 12px;
}

.tl-title {
  font-weight: 600;
  color: #303133;
}

.tl-desc {
  margin-top: 4px;
  color: #606266;
  font-size: 13px;
}
</style>

