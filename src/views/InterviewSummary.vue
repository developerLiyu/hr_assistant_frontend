<template>
  <div class="page">
    <div class="top-bar">
      <el-breadcrumb separator="/">
        <el-breadcrumb-item>
          <a class="crumb" @click.prevent="goBack">{{ backLabel }}</a>
        </el-breadcrumb-item>
        <el-breadcrumb-item>面试摘要</el-breadcrumb-item>
      </el-breadcrumb>
    </div>

    <el-row :gutter="16" class="layout">
      <!-- 左侧：主体内容 -->
      <el-col :span="19" :xs="24">
        <!-- 顶部信息栏（按原型收紧展示） -->
        <el-card class="card top-card" shadow="never">
          <div class="top-info">
            <div class="top-left">
              <div class="name">{{ candidateName }}</div>
              <el-tag type="primary" effect="light" class="pos-tag">{{ positionName }}</el-tag>
            </div>
            <div class="top-right">
              <div class="meta"><span class="k">面试日期：</span>{{ interviewDate }}</div>
              <div class="meta"><span class="k">面试时长：</span>{{ durationText }}</div>
            </div>
          </div>
        </el-card>

        <div class="content">
          <!-- 卡片1：面试概要 -->
          <el-card class="card" shadow="never">
        <template #header>
          <div class="card-hd">
            <span class="card-title">面试概要</span>
            <div class="hd-actions">
              <el-button v-if="!edit.overview" link :icon="Edit" @click="startEdit">编辑</el-button>
              <template v-else>
                <el-button link @click="cancelEdit">取消</el-button>
                <el-button type="primary" link :loading="edit.saving" @click="saveOverview">保存</el-button>
              </template>
            </div>
          </div>
        </template>

        <div class="overview-box">
          <div v-if="!edit.overview" class="overview-text">{{ summary.summary_overview || '暂无面试概要' }}</div>
          <el-input v-else v-model="edit.overviewText" type="textarea" :rows="6" />
        </div>
      </el-card>

      <!-- 卡片2：核心问答 -->
      <el-card class="card" shadow="never">
        <template #header>
          <div class="card-title">核心问答</div>
        </template>

        <el-collapse v-if="(summary.key_qa || []).length" accordion>
          <el-collapse-item v-for="(qa, idx) in summary.key_qa || []" :key="idx" :name="String(idx)">
            <template #title>
              <span class="q-title"><b>Q：</b>{{ qa.question || '-' }}</span>
            </template>
            <div class="qa-body">
              <div class="a-line"><b>A：</b>{{ qa.answer_summary || '-' }}</div>
              <div class="quality">
                <span class="k">回答质量：</span>
                <el-tag :type="qualityTagType(qa.answer_quality)" size="small" effect="plain">
                  {{ qa.answer_quality || '一般' }}
                </el-tag>
              </div>
            </div>
          </el-collapse-item>
        </el-collapse>
        <el-empty v-else description="暂无核心问答" />
      </el-card>

      <!-- 卡片3：能力标签 -->
      <el-card class="card" shadow="never">
        <template #header>
          <div class="card-title">能力标签</div>
        </template>

        <div class="tag-area">
          <div class="tag-row">
            <div class="tag-label">技术能力：</div>
            <div class="tags">
              <el-tag v-for="(t, idx) in techSkills" :key="idx" type="primary" effect="plain" class="tag">
                {{ t }}
              </el-tag>
              <span v-if="!techSkills.length" class="muted">暂无</span>
            </div>
          </div>
          <div class="tag-row">
            <div class="tag-label">软技能：</div>
            <div class="tags">
              <el-tag v-for="(t, idx) in softSkills" :key="idx" type="success" effect="plain" class="tag">
                {{ t }}
              </el-tag>
              <span v-if="!softSkills.length" class="muted">暂无</span>
            </div>
          </div>
        </div>
      </el-card>

      <!-- 卡片4：亮点与疑虑 -->
      <el-card class="card" shadow="never">
        <template #header>
          <div class="card-title">亮点与疑虑</div>
        </template>

        <el-row :gutter="16">
          <el-col :span="12" :xs="24">
            <div class="side-title ok">
              <el-icon><CircleCheckFilled /></el-icon>
              亮点
            </div>
            <ul class="list" v-if="highlights.length">
              <li v-for="(x, idx) in highlights" :key="idx" class="li ok">
                <el-icon class="li-icon"><Select /></el-icon>
                <span class="li-text">{{ x }}</span>
              </li>
            </ul>
            <div v-else class="muted">暂无亮点</div>
          </el-col>
          <el-col :span="12" :xs="24">
            <div class="side-title warn">
              <el-icon><WarningFilled /></el-icon>
              疑虑点
            </div>
            <ul class="list" v-if="concerns.length">
              <li v-for="(x, idx) in concerns" :key="idx" class="li warn">
                <el-icon class="li-icon"><QuestionFilled /></el-icon>
                <span class="li-text">{{ x }}</span>
              </li>
            </ul>
            <div v-else class="muted">暂无疑虑点</div>
          </el-col>
        </el-row>
      </el-card>

      <!-- 卡片5：候选人提问 -->
      <el-card class="card" shadow="never">
        <template #header>
          <div class="card-title">候选人提问</div>
        </template>

        <ul class="list" v-if="candidateQuestions.length">
          <li v-for="(x, idx) in candidateQuestions" :key="idx" class="li">
            <el-icon class="li-icon"><ChatDotRound /></el-icon>
            <span class="li-text">{{ x }}</span>
          </li>
        </ul>
        <div v-else class="muted">候选人未提问</div>
      </el-card>
        </div>
      </el-col>

      <!-- 右侧：操作栏（sticky，不覆盖内容） -->
      <el-col :span="5" :xs="24">
        <div class="aside">
          <el-card class="aside-card" shadow="never">
            <div class="aside-actions">
              <el-button type="primary" plain :loading="regenLoading" class="aside-btn" @click="onRegenerate">
                重新生成摘要
              </el-button>
              <el-button type="primary" :loading="evalLoading" class="aside-btn" @click="onGenerateEvaluation">
                生成评价
              </el-button>
              <el-button type="primary" plain class="aside-btn" @click="toEvaluation">查看评价</el-button>
              <el-button type="primary" plain class="aside-btn" @click="goBack">返回录音</el-button>
            </div>
          </el-card>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import {
  ChatDotRound,
  CircleCheckFilled,
  Edit,
  QuestionFilled,
  Select,
  WarningFilled,
} from '@element-plus/icons-vue'

import { getRecordingDetailApi } from '../api/recording'
import { getResumeDetailApi } from '../api/resume'
import { getSummaryApi, regenerateSummaryApi, updateSummaryApi, type InterviewSummary } from '../api/summary'
import { generateEvaluationApi } from '../api/evaluation'

const route = useRoute()
const router = useRouter()

const recordingId = computed(() => Number(route.params.recordingId))
const backPath = computed(() => (route.query.from === 'recording' ? '/recording' : '/recording'))
const backLabel = computed(() => (route.query.from === 'recording' ? '录音管理' : '录音管理'))

const candidateName = ref('—')
const positionName = ref('—')
const interviewDate = ref('—')
const durationText = ref('—')

const summary = reactive<InterviewSummary>({
  id: 0,
  recording_id: 0,
  resume_id: 0,
  summary_overview: '',
  key_qa: [],
  technical_skills: [],
  soft_skills: [],
  highlights: [],
  concerns: [],
  candidate_questions: [],
  created_at: '',
  updated_at: '',
})

const edit = reactive({
  overview: false,
  overviewText: '',
  saving: false,
})

const regenLoading = ref(false)
const evalLoading = ref(false)
const lastEvaluationId = ref<number | null>(null)

const techSkills = computed(() => (Array.isArray(summary.technical_skills) ? summary.technical_skills : []).map(String).filter(Boolean))
const softSkills = computed(() => (Array.isArray(summary.soft_skills) ? summary.soft_skills : []).map(String).filter(Boolean))
const highlights = computed(() => (Array.isArray(summary.highlights) ? summary.highlights : []).map(String).filter(Boolean))
const concerns = computed(() => (Array.isArray(summary.concerns) ? summary.concerns : []).map(String).filter(Boolean))
const candidateQuestions = computed(() =>
  (Array.isArray(summary.candidate_questions) ? summary.candidate_questions : []).map(String).filter(Boolean),
)

function goBack() {
  router.push(backPath.value)
}

function formatDuration(sec?: number | null) {
  if (sec == null) return '—'
  const s = Math.max(0, Math.floor(sec))
  const h = String(Math.floor(s / 3600)).padStart(2, '0')
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
  const ss = String(s % 60).padStart(2, '0')
  return `${h}:${m}:${ss}`
}

function qualityTagType(v?: string | null) {
  const t = String(v || '').trim()
  if (t === '优秀') return 'success'
  if (t === '良好') return 'primary'
  if (t === '一般') return 'info'
  if (t === '较差') return 'danger'
  return 'info'
}

function startEdit() {
  edit.overview = true
  edit.overviewText = summary.summary_overview || ''
}

function cancelEdit() {
  edit.overview = false
  edit.overviewText = ''
}

async function saveOverview() {
  if (!summary.id) return
  edit.saving = true
  try {
    const resp = await updateSummaryApi(summary.id, { summary_overview: edit.overviewText })
    Object.assign(summary, resp.data?.data || {})
    ElMessage.success('已保存')
    cancelEdit()
  } catch {
    // 拦截器已提示
  } finally {
    edit.saving = false
  }
}

async function loadAll() {
  // 1) 录音信息（日期/时长/关联简历）
  try {
    const rec = await getRecordingDetailApi(recordingId.value)
    const d = rec.data?.data
    interviewDate.value = d?.interview_date ? String(d.interview_date) : '—'
    durationText.value = formatDuration(d?.duration)
    // 2) 简历信息（姓名/岗位名）
    if (d?.resume_id) {
      try {
        const rr = await getResumeDetailApi(Number(d.resume_id))
        const rd = rr.data?.data
        candidateName.value = rd?.candidate_name || '—'
        positionName.value = rd?.position_name || '—'
      } catch {
        // ignore
      }
    }
  } catch {
    // ignore
  }

  // 3) 摘要信息
  try {
    const resp = await getSummaryApi(recordingId.value)
    Object.assign(summary, resp.data?.data || {})
  } catch {
    // 若暂无摘要，不让页面报错
    Object.assign(summary, {
      id: 0,
      recording_id: recordingId.value,
      resume_id: 0,
      summary_overview: '',
      key_qa: [],
      technical_skills: [],
      soft_skills: [],
      highlights: [],
      concerns: [],
      candidate_questions: [],
      created_at: '',
      updated_at: '',
    })
  }
}

async function onRegenerate() {
  if (!summary.id) {
    ElMessage.warning('暂无摘要记录，请先在录音管理中生成摘要')
    return
  }
  regenLoading.value = true
  try {
    const resp = await regenerateSummaryApi(summary.id)
    Object.assign(summary, resp.data?.data || {})
    ElMessage.success('已重新生成')
  } catch {
    // 拦截器已提示
  } finally {
    regenLoading.value = false
  }
}

function toEvaluation() {
  router.push({
    path: '/evaluation',
    query: {
      from: 'summary',
      recording_id: String(recordingId.value),
      summary_id: String(summary.id || ''),
      evaluation_id: lastEvaluationId.value != null ? String(lastEvaluationId.value) : '',
      resume_id: String(summary.resume_id || ''),
    },
  })
}

async function onGenerateEvaluation() {
  if (!summary.id) {
    ElMessage.warning('暂无摘要记录，请先生成摘要后再生成评价')
    return
  }
  if (evalLoading.value) return
  evalLoading.value = true
  try {
    ElMessage.info('AI正在生成面试评价...')
    const resp = await generateEvaluationApi(summary.id)
    const ev = resp.data?.data
    if (ev?.id) lastEvaluationId.value = Number(ev.id)
    ElMessage.success('面试评价已生成')
  } catch {
    // 拦截器已提示
  } finally {
    evalLoading.value = false
  }
}

onMounted(loadAll)
</script>

<style scoped>
.page {
  padding: 12px 8px 22px;
}

.top-bar {
  margin-bottom: 12px;
}

.crumb {
  color: #409eff;
  cursor: pointer;
}

.title {
  margin: 0 0 12px;
  font-size: 18px;
  font-weight: 800;
  color: #303133;
}

.content {
  display: flex;
  flex-direction: column;
  gap: 16px; /* 卡片之间间距16px */
}

.card {
  border-radius: 8px;
}

.top-card :deep(.el-card__body) {
  padding: 16px;
}

.top-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.top-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.name {
  font-size: 24px;
  font-weight: 900;
  color: #303133;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.pos-tag {
  flex: 0 0 auto;
}

.top-right {
  display: flex;
  gap: 14px;
  color: #606266;
  font-size: 13px;
  white-space: nowrap;
}

.meta {
  display: inline-flex;
  gap: 6px;
  align-items: center;
}

.k {
  color: #909399;
}

.card-hd {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.card-title {
  font-weight: 900;
  color: #303133;
}

.overview-box {
  background: #f5f7fa;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 12px;
}

.overview-text {
  color: #303133;
  line-height: 1.7;
  white-space: pre-wrap;
}

.q-title {
  font-size: 15px;
  font-weight: 800;
  color: #303133;
}

.qa-body {
  color: #606266;
  font-size: 14px;
  line-height: 1.7;
}

.a-line {
  margin-bottom: 8px;
}

.quality {
  display: flex;
  align-items: center;
  gap: 8px;
}

.tag-area {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.tag-row {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  flex-wrap: wrap;
}

.tag-label {
  width: 70px;
  color: #909399;
  font-weight: 700;
  font-size: 13px;
  white-space: nowrap;
}

.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tag {
  border-radius: 999px;
}

.side-title {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-weight: 900;
  margin-bottom: 10px;
}

.side-title.ok {
  color: #67c23a;
}

.side-title.warn {
  color: #e6a23c;
}

.list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.li {
  display: flex;
  gap: 8px;
  align-items: flex-start;
}

.li-icon {
  margin-top: 2px;
}

.li.ok .li-icon {
  color: #67c23a;
}

.li.warn .li-icon {
  color: #e6a23c;
}

.li-text {
  color: #606266;
  font-size: 14px;
  line-height: 1.6;
  white-space: pre-wrap;
}

.muted {
  color: #909399;
}

.aside {
  position: sticky;
  top: 12px;
}

.aside-card {
  border-radius: 8px;
}

.aside-actions {
  display: flex;
  flex-direction: column;
  gap: 10px; /* 按钮之间留空隙 */
}

.aside-btn {
  width: 100%;
  margin: 0 !important; /* 清理 element 默认 button 间距 */
}
</style>

