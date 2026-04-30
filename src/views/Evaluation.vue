<template>
  <div class="page">
    <div class="top-bar">
      <el-breadcrumb separator="/">
        <template v-if="fromSummary">
          <el-breadcrumb-item>
            <a class="crumb" @click.prevent="goBack">面试摘要</a>
          </el-breadcrumb-item>
          <el-breadcrumb-item>面试评价</el-breadcrumb-item>
        </template>
        <template v-else>
          <el-breadcrumb-item>面试评价</el-breadcrumb-item>
        </template>
      </el-breadcrumb>
    </div>

    <!-- 默认进入：先展示评价列表 -->
    <template v-if="mode === 'list'">
      <el-card class="card" shadow="never" v-loading="listLoading">
        <template #header>
          <div class="list-head">
            <div class="card-title">面试评价列表</div>
            <el-button size="small" :loading="listLoading" @click="loadEvaluationList">刷新</el-button>
          </div>
        </template>
        <el-table :data="evaluationList" border stripe style="width: 100%">
          <el-table-column prop="id" label="ID" width="90" align="center" />
          <el-table-column label="候选人" min-width="140" align="center">
            <template #default="{ row }">
              {{ resumeNameMap[row.resume_id] || '—' }}
            </template>
          </el-table-column>
          <el-table-column label="综合得分" width="110" align="center">
            <template #default="{ row }">{{ Number(row.total_score || 0).toFixed(0) }}</template>
          </el-table-column>
          <el-table-column prop="recommendation" label="推荐" width="120" align="center" />
          <el-table-column prop="ai_comment" label="AI综合评语" min-width="260" show-overflow-tooltip />
          <el-table-column prop="created_at" label="生成时间" min-width="180" align="center" />
          <el-table-column label="操作" width="120" align="center" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="openDetail(row)">详情</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card>
    </template>

    <!-- 详情模式：页面结构内容与当前一致 -->
    <template v-else>
      <div class="detail-top">
        <el-button v-if="!fromSummary" @click="backToList">返回列表</el-button>
      </div>

      <el-row :gutter="20" class="main">
      <!-- 左侧评分区 -->
      <el-col :span="10" :xs="24">
        <div class="left sticky">
          <el-card class="card" shadow="never" v-loading="loading">
            <div class="cand">
              <div class="cand-name">{{ candidateName }}</div>
              <el-tag type="primary" effect="light">{{ positionName }}</el-tag>
              <div class="cand-date"><span class="k">面试日期：</span>{{ interviewDate }}</div>
            </div>

            <div class="total">
              <el-progress
                type="circle"
                :percentage="circlePercent"
                :width="150"
                :stroke-width="10"
                :color="scoreColor(totalScore)"
              >
                <template #default>
                  <div class="total-num">{{ totalScoreText }}</div>
                </template>
              </el-progress>
              <div class="rec">
                <el-tag :type="recommendTagType(totalScore)" size="large" effect="plain">
                  {{ recommendText(totalScore) }}
                </el-tag>
              </div>
            </div>

            <div class="dims">
              <div v-for="d in dimRows" :key="d.key" class="dim">
                <div class="dim-top">
                  <div class="dim-name">{{ d.label }} {{ d.weight }}</div>
                  <div class="dim-score">{{ d.score }}</div>
                </div>
                <el-progress
                  :percentage="clampPercent(d.score)"
                  :stroke-width="10"
                  :color="scoreColor(d.score)"
                  :show-text="false"
                />
                <div class="dim-comment">{{ d.comment || '—' }}</div>
              </div>
            </div>

            <div class="radar-wrap">
              <div ref="radarRef" class="radar"></div>
            </div>
          </el-card>
        </div>
      </el-col>

      <!-- 右侧评价详情 -->
      <el-col :span="14" :xs="24">
        <div class="right">
          <el-card class="card" shadow="never" v-loading="loading">
            <template #header>
              <div class="card-title">AI综合评语</div>
            </template>
            <div class="ai-text">{{ evalData.ai_comment || '暂无综合评语' }}</div>
          </el-card>

          <el-card class="card" shadow="never" v-loading="loading">
            <template #header>
              <div class="card-title">各维度详细评价</div>
            </template>
            <el-collapse accordion>
              <el-collapse-item v-for="d in dimRows" :key="d.key" :name="d.key">
                <template #title>
                  <span class="col-title">{{ d.label }}（{{ d.score }}分）</span>
                </template>
                <div class="col-body">{{ d.detail || '暂无详细评价' }}</div>
              </el-collapse-item>
            </el-collapse>
          </el-card>

          <el-card class="card" shadow="never" v-loading="loading">
            <template #header>
              <div class="card-title">核心优势与待提升</div>
            </template>
            <el-row :gutter="16">
              <el-col :span="12" :xs="24">
                <div class="side-title ok">核心优势</div>
                <ul v-if="strengths.length" class="list ok">
                  <li v-for="(x, idx) in strengths" :key="idx" class="li">{{ x }}</li>
                </ul>
                <div v-else class="muted">暂无</div>
              </el-col>
              <el-col :span="12" :xs="24">
                <div class="side-title warn">待提升领域</div>
                <ul v-if="improvements.length" class="list warn">
                  <li v-for="(x, idx) in improvements" :key="idx" class="li">{{ x }}</li>
                </ul>
                <div v-else class="muted">暂无</div>
              </el-col>
            </el-row>
          </el-card>

          <el-card class="card" shadow="never" v-loading="loading">
            <template #header>
              <div class="card-title">HR补充评价</div>
            </template>
            <el-input v-model="hrComment" type="textarea" :rows="4" placeholder="填写HR补充评价内容" />
            <div class="hr-actions">
              <el-button type="primary" :loading="savingHr" @click="saveHr">保存</el-button>
            </div>
          </el-card>

          <el-card class="card suggest" shadow="never" v-loading="loading">
            <template #header>
              <div class="card-title">录用建议</div>
            </template>
            <div class="suggest-text">{{ evalData.hiring_suggestion || evalData.recommendation || '暂无建议' }}</div>
          </el-card>
        </div>
      </el-col>
      </el-row>

      <!-- 底部操作栏 -->
      <el-card class="bottom" shadow="never">
        <div class="bottom-actions">
          <div class="left-actions">
            <el-button type="success" size="large" @click="markStatus(2)">通过</el-button>
            <el-button type="warning" size="large" @click="markStatus(3)">待定</el-button>
            <el-button type="danger" size="large" @click="markStatus(5)">淘汰</el-button>
          </div>
          <el-button size="large" @click="exportReport">导出评价报告</el-button>
        </div>
      </el-card>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'

import { getResumeDetailApi } from '../api/resume'
import { updateResumeStatusApi } from '../api/resume'
import { getRecordingDetailApi } from '../api/recording'
import {
  getEvaluationDetailApi,
  getEvaluationHistoryApi,
  getEvaluationListApi,
  updateHrCommentApi,
  type InterviewEvaluation,
} from '../api/evaluation'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const savingHr = ref(false)
const listLoading = ref(false)

type Mode = 'list' | 'detail'
const mode = ref<Mode>('list')

const evaluationId = computed(() => Number(route.query.evaluation_id || 0))
const resumeId = computed(() => Number(route.query.resume_id || 0))
const recordingId = computed(() => Number(route.query.recording_id || 0))
const fromSummary = computed(() => route.query.from === 'summary')

function goBack() {
  const rid = recordingId.value
  if (route.query.from === 'summary' && rid) {
    router.push({ path: `/summary/${rid}`, query: { from: 'recording' } })
    return
  }
  router.push('/recording')
}

const evaluationList = ref<InterviewEvaluation[]>([])
const resumeNameMap = reactive<Record<number, string>>({})

async function fillCandidateNames(list: InterviewEvaluation[]) {
  const ids = Array.from(
    new Set(
      list
        .map((x) => Number(x.resume_id || 0))
        .filter((n) => Number.isFinite(n) && n > 0 && !resumeNameMap[n]),
    ),
  )
  if (!ids.length) return

  const concurrency = 6
  for (let i = 0; i < ids.length; i += concurrency) {
    const chunk = ids.slice(i, i + concurrency)
    await Promise.all(
      chunk.map(async (rid) => {
        try {
          const rr = await getResumeDetailApi(rid)
          const rd = rr.data?.data as any
          resumeNameMap[rid] = String(rd?.candidate_name || rd?.name || '—')
        } catch {
          resumeNameMap[rid] = '—'
        }
      }),
    )
  }
}

async function loadEvaluationList() {
  listLoading.value = true
  try {
    const resp = await getEvaluationListApi()
    const list = resp.data?.data || []
    evaluationList.value = list
    await fillCandidateNames(list)
  } catch {
    evaluationList.value = []
  } finally {
    listLoading.value = false
  }
}

async function openDetail(row: InterviewEvaluation) {
  const q: any = {
    evaluation_id: row.id ? String(row.id) : '',
    resume_id: row.resume_id ? String(row.resume_id) : '',
    recording_id: row.recording_id ? String(row.recording_id) : '',
  }
  await router.push({ path: '/evaluation', query: q })
  mode.value = 'detail'
  await loadMeta()
  await loadEvaluation()
}

async function backToList() {
  mode.value = 'list'
  await router.push({ path: '/evaluation', query: {} })
  await loadEvaluationList()
}

const candidateName = ref('—')
const positionName = ref('—')
const interviewDate = ref('—')

const evalData = reactive<InterviewEvaluation>({
  professional_score: 0,
  logic_score: 0,
  communication_score: 0,
  learning_score: 0,
  teamwork_score: 0,
  culture_score: 0,
  total_score: 0,
  recommendation: '',
})

const hrComment = ref('')

const totalScore = computed(() => Number(evalData.total_score || 0))
const totalScoreText = computed(() => (Number.isFinite(totalScore.value) ? totalScore.value.toFixed(0) : '0'))
const circlePercent = computed(() => clampPercent(totalScore.value))

function clampPercent(v: number) {
  const n = Number(v || 0)
  return Math.max(0, Math.min(100, Math.round(n)))
}

function scoreColor(v: number) {
  const n = Number(v || 0)
  if (n >= 90) return '#67c23a'
  if (n >= 70) return '#409eff'
  if (n >= 60) return '#909399'
  return '#f56c6c'
}

function recommendTagType(v: number) {
  const n = Number(v || 0)
  if (n >= 90) return 'success'
  if (n >= 70) return 'primary'
  if (n >= 55) return 'info'
  return 'danger'
}

function recommendText(v: number) {
  const n = Number(v || 0)
  if (n >= 90) return '强烈推荐'
  if (n >= 70) return '推荐'
  if (n >= 55) return '一般'
  return '不推荐'
}

function parseList(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String).filter(Boolean)
  if (typeof v === 'string' && v.trim()) {
    try {
      const j = JSON.parse(v)
      if (Array.isArray(j)) return j.map(String).filter(Boolean)
    } catch {
      // ignore
    }
  }
  return []
}

const strengths = computed(() => parseList(evalData.key_strengths))
const improvements = computed(() => parseList(evalData.improvement_areas))

const dimRows = computed(() => {
  const e = evalData
  return [
    {
      key: 'professional',
      label: '专业能力',
      weight: '30%',
      score: Number(e.professional_score || 0),
      comment: shortText(e.professional_comment),
      detail: e.professional_comment || '',
    },
    { key: 'logic', label: '逻辑思维', weight: '20%', score: Number(e.logic_score || 0), comment: shortText(e.logic_comment), detail: e.logic_comment || '' },
    {
      key: 'communication',
      label: '沟通表达',
      weight: '15%',
      score: Number(e.communication_score || 0),
      comment: shortText(e.communication_comment),
      detail: e.communication_comment || '',
    },
    { key: 'learning', label: '学习能力', weight: '15%', score: Number(e.learning_score || 0), comment: shortText(e.learning_comment), detail: e.learning_comment || '' },
    { key: 'teamwork', label: '团队协作', weight: '10%', score: Number(e.teamwork_score || 0), comment: shortText(e.teamwork_comment), detail: e.teamwork_comment || '' },
    { key: 'culture', label: '文化匹配', weight: '10%', score: Number(e.culture_score || 0), comment: shortText(e.culture_comment), detail: e.culture_comment || '' },
  ]
})

function shortText(v?: string | null) {
  const s = String(v || '').trim()
  if (!s) return ''
  return s.length > 16 ? `${s.slice(0, 16)}...` : s
}

// radar
const radarRef = ref<HTMLDivElement | null>(null)
let chart: echarts.ECharts | null = null

function renderRadar() {
  if (!radarRef.value) return
  if (!chart) chart = echarts.init(radarRef.value)
  const indicators = dimRows.value.map((d) => ({ name: d.label, max: 100 }))
  const values = dimRows.value.map((d) => clampPercent(d.score))
  chart.setOption({
    tooltip: { show: false },
    radar: {
      indicator: indicators,
      splitNumber: 4,
      axisName: { color: '#606266', fontSize: 12 },
      splitLine: { lineStyle: { color: ['#e5e7eb'] } },
      splitArea: { areaStyle: { color: ['rgba(64,158,255,0.06)', 'rgba(64,158,255,0.02)'] } },
      axisLine: { lineStyle: { color: '#e5e7eb' } },
    },
    series: [
      {
        type: 'radar',
        data: [
          {
            value: values,
            areaStyle: { color: 'rgba(64,158,255,0.25)' },
            lineStyle: { color: '#409eff', width: 2 },
            itemStyle: { color: '#409eff' },
          },
        ],
      },
    ],
  })
  chart.resize()
}

function onResize() {
  chart?.resize()
}

async function loadMeta() {
  // resume meta
  if (resumeId.value) {
    try {
      const rr = await getResumeDetailApi(resumeId.value)
      const rd = rr.data?.data
      if (rd?.candidate_name) candidateName.value = rd.candidate_name
      if (rd?.position_name) positionName.value = rd.position_name
    } catch {
      // ignore
    }
  }
  // interview date from recording
  if (recordingId.value) {
    try {
      const rec = await getRecordingDetailApi(recordingId.value)
      const d = rec.data?.data
      if (d?.interview_date) interviewDate.value = String(d.interview_date)
    } catch {
      // ignore
    }
  }
}

async function loadEvaluation() {
  loading.value = true
  try {
    let ev: any = null
    if (evaluationId.value) {
      const resp = await getEvaluationDetailApi(evaluationId.value)
      ev = resp.data?.data
    } else if (resumeId.value) {
      const hist = await getEvaluationHistoryApi(resumeId.value)
      const body = hist.data as any
      const list = Array.isArray(body?.data) ? body.data : []
      ev = list[0] || null
    }
    if (ev) {
      Object.assign(evalData, ev)
      hrComment.value = String(ev.hr_comment || '')
    }
  } catch {
    // ignore
  } finally {
    loading.value = false
    await nextTick()
    renderRadar()
  }
}

async function saveHr() {
  if (!evalData.id) return ElMessage.warning('暂无评价记录')
  savingHr.value = true
  try {
    await updateHrCommentApi(Number(evalData.id), hrComment.value || '')
    ElMessage.success('已保存')
  } catch {
    // interceptor
  } finally {
    savingHr.value = false
  }
}

async function markStatus(status: number) {
  if (!resumeId.value) return ElMessage.warning('缺少简历ID，无法更新状态')
  try {
    await updateResumeStatusApi(resumeId.value, status)
    ElMessage.success('状态已更新')
  } catch {
    // interceptor
  }
}

function exportReport() {
  try {
    const lines: string[] = []
    lines.push(`候选人：${candidateName.value}`)
    lines.push(`岗位：${positionName.value}`)
    lines.push(`面试日期：${interviewDate.value}`)
    lines.push(`综合得分：${totalScore.value}`)
    lines.push(`推荐：${evalData.recommendation || ''}`)
    lines.push('')
    lines.push('AI综合评语：')
    lines.push(String(evalData.ai_comment || ''))
    lines.push('')
    lines.push('优势：')
    strengths.value.forEach((x) => lines.push(`- ${x}`))
    lines.push('待提升：')
    improvements.value.forEach((x) => lines.push(`- ${x}`))
    lines.push('')
    lines.push('录用建议：')
    lines.push(String(evalData.hiring_suggestion || ''))
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `面试评价_${Date.now()}.txt`
    a.click()
    URL.revokeObjectURL(url)
  } catch {
    ElMessage.error('导出失败')
  }
}

onMounted(async () => {
  // 默认从菜单进入：展示列表；从摘要跳转：直接展示详情（保持原有结构）
  if (fromSummary.value) {
    mode.value = 'detail'
    await loadMeta()
    await loadEvaluation()
  } else if (evaluationId.value) {
    mode.value = 'detail'
    await loadMeta()
    await loadEvaluation()
  } else {
    mode.value = 'list'
    await loadEvaluationList()
  }
  window.addEventListener('resize', onResize)
})

watch(
  () => [evalData.professional_score, evalData.logic_score, evalData.communication_score, evalData.learning_score, evalData.teamwork_score, evalData.culture_score],
  () => {
    nextTick().then(renderRadar)
  },
)

onUnmounted(() => {
  window.removeEventListener('resize', onResize)
  if (chart) {
    chart.dispose()
    chart = null
  }
})
</script>

<style scoped>
.page {
  padding: 12px 8px 80px;
}

.top-bar {
  margin-bottom: 12px;
}

.crumb {
  color: #409eff;
  cursor: pointer;
}

.main {
  align-items: flex-start;
}

.card {
  border-radius: 8px;
  margin-bottom: 16px;
}
.list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.detail-top {
  margin-bottom: 12px;
}

.left.sticky {
  position: sticky;
  top: 12px;
}

.cand-name {
  font-size: 22px;
  font-weight: 900;
  color: #303133;
}

.cand {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.cand-date {
  color: #606266;
  font-size: 13px;
}

.k {
  color: #909399;
}

.total {
  margin-top: 14px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.total-num {
  font-size: 28px;
  font-weight: 900;
  color: #303133;
}

.dims {
  margin-top: 16px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.dim-top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 10px;
}

.dim-name {
  font-weight: 800;
  color: #303133;
  font-size: 13px;
}

.dim-score {
  font-weight: 900;
  color: #303133;
  font-size: 13px;
  white-space: nowrap;
}

.dim-comment {
  margin-top: 6px;
  color: #606266;
  font-size: 12px;
  line-height: 1.5;
}

.radar-wrap {
  margin-top: 18px;
  display: flex;
  justify-content: center;
}

.radar {
  width: 320px;
  height: 260px;
}

.right {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.card-title {
  font-weight: 900;
  color: #303133;
}

.ai-text {
  color: #303133;
  line-height: 1.7;
  white-space: pre-wrap;
}

.col-title {
  font-weight: 800;
  color: #303133;
}

.col-body {
  color: #606266;
  line-height: 1.7;
  white-space: pre-wrap;
}

.side-title {
  font-weight: 900;
  margin-bottom: 8px;
}

.list {
  margin: 0;
  padding-left: 18px;
  line-height: 1.7;
}

.list.ok {
  color: #67c23a;
}

.list.warn {
  color: #e6a23c;
}

.li {
  color: #606266;
}

.muted {
  color: #909399;
}

.hr-actions {
  margin-top: 10px;
  display: flex;
  justify-content: flex-end;
}

.suggest {
  background: #f5f7fa;
  border: 1px solid #ebeef5;
}

.suggest-text {
  color: #303133;
  line-height: 1.7;
}

.bottom {
  position: fixed;
  left: 220px; /* 侧边栏宽度 + 间隙的粗略值，避免遮挡内容 */
  right: 12px;
  bottom: 12px;
  z-index: 10;
  border-radius: 8px;
}

.bottom-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.left-actions {
  display: inline-flex;
  gap: 10px;
  flex-wrap: wrap;
}
</style>

