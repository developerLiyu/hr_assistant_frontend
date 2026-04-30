<template>
  <div class="page">
    <el-breadcrumb separator="/">
      <el-breadcrumb-item>
        <a class="crumb-link" @click.prevent="goList">{{ backLabel }}</a>
      </el-breadcrumb-item>
      <el-breadcrumb-item>简历详情</el-breadcrumb-item>
    </el-breadcrumb>

    <!-- 首行：基本信息 + 操作（与原型一致） -->
    <el-row :gutter="20" class="main-row">
      <el-col :span="17" :xs="24">
        <el-card class="card card--basic" shadow="never">
          <template #header>
            <div class="card-title">基本信息</div>
          </template>
          <div class="base">
            <el-avatar :size="80">{{ String(detail.candidate_name || 'A').slice(0, 1) }}</el-avatar>
            <div class="base-right">
              <div class="name">{{ detail.candidate_name || '-' }}</div>
              <div class="pos-line">
                {{ detail.current_position || '—'
                }}{{ detail.current_company ? ` · ${detail.current_company}` : '' }}
              </div>
              <div class="edu-line">{{ eduWorkLine }}</div>
              <div class="tag-row">
                <el-tag :type="statusTagType(detail.status)" effect="light" round class="status-chip">
                  {{ statusText(detail.status) }}
                </el-tag>
                <template v-if="(detail.skills || []).length">
                  <el-tag
                    v-for="(s, idx) in detail.skills || []"
                    :key="idx"
                    effect="plain"
                    type="info"
                    round
                    class="skill-chip"
                  >
                    {{ String(s) }}
                  </el-tag>
                </template>
              </div>
              <el-descriptions :column="3" size="small" class="desc">
                <el-descriptions-item label="手机号">{{ detail.phone || '-' }}</el-descriptions-item>
                <el-descriptions-item label="邮箱">{{ detail.email || '-' }}</el-descriptions-item>
                <el-descriptions-item label="学历">{{ detail.education || '-' }}</el-descriptions-item>
                <el-descriptions-item label="工作年限">{{ formatYears(detail.work_years) }}</el-descriptions-item>
                <el-descriptions-item label="所在城市">{{ cityText }}</el-descriptions-item>
                <el-descriptions-item label="关联岗位">{{ positionDisplay }}</el-descriptions-item>
              </el-descriptions>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="7" :xs="24">
        <div class="right sticky-wrap">
          <el-card class="card" shadow="never">
            <template #header>
              <div class="card-title">操作</div>
            </template>
            <div class="action-grid">
              <el-button type="primary" :icon="Document" :loading="loadingGen" @click="onGenerateQuestions">
                生成面试题
              </el-button>
              <el-button :icon="Star" :loading="loadingEval" @click="onSmartEvaluation">智能评价</el-button>
              <el-button :icon="Download" @click="onDownload">下载简历</el-button>
              <el-button type="danger" :icon="Delete" @click="onDelete">删除</el-button>
            </div>
            <div class="hint">状态与关联岗位请在「简历管理」列表中直接编辑保存。</div>
          </el-card>
        </div>
      </el-col>
    </el-row>

    <!-- AI 摘要全宽 -->
    <el-row class="section-row">
      <el-col :span="24">
        <el-card class="card" shadow="never">
          <template #header>
            <div class="card-title card-title--inline">
              <el-icon class="title-icon"><Document /></el-icon>
              AI简历摘要
            </div>
          </template>
          <div class="summary">{{ detail.resume_summary || defaultSummary }}</div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 工作经历 / 项目经验 并排 -->
    <el-row :gutter="16" class="section-row">
      <el-col :span="12" :xs="24">
        <el-card class="card h-fill" shadow="never">
          <template #header>
            <div class="card-title card-title--inline">
              <el-icon class="title-icon"><OfficeBuilding /></el-icon>
              工作经历
            </div>
          </template>
          <el-timeline v-if="workExp.length">
            <el-timeline-item v-for="(it, idx) in workExp" :key="idx" :timestamp="expTime(it)" placement="top">
              <div class="tl-title">{{ it.company || '公司未知' }}</div>
              <div class="tl-sub">{{ it.position || '' }}</div>
              <div class="tl-desc">{{ it.description || '-' }}</div>
            </el-timeline-item>
          </el-timeline>
          <el-empty v-else description="暂无工作经历" />
        </el-card>
      </el-col>
      <el-col :span="12" :xs="24">
        <el-card class="card h-fill" shadow="never">
          <template #header>
            <div class="card-title card-title--inline">
              <el-icon class="title-icon"><Promotion /></el-icon>
              项目经验
            </div>
          </template>
          <el-collapse v-if="projectExp.length">
            <el-collapse-item
              v-for="(p, idx) in projectExp"
              :key="idx"
              :title="p.project_name || `项目${Number(idx) + 1}`"
            >
              <div class="kv"><span class="k">角色：</span>{{ p.role || '-' }}</div>
              <div class="kv"><span class="k">描述：</span>{{ p.description || '-' }}</div>
            </el-collapse-item>
          </el-collapse>
          <el-empty v-else description="暂无项目经验" />
        </el-card>
      </el-col>
    </el-row>

    <el-row v-if="eduExp.length" class="section-row">
      <el-col :span="24">
        <el-card class="card" shadow="never">
          <template #header>
            <div class="card-title">教育经历</div>
          </template>
          <div class="edu">
            <div v-for="(e, idx) in eduExp" :key="idx" class="edu-item">
              <div class="edu-main">{{ e.school || '-' }} · {{ e.major || '-' }}</div>
              <div class="edu-sub">{{ e.degree || detail.education || '-' }} · {{ eduTime(e) }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Document, Download, OfficeBuilding, Promotion, Star } from '@element-plus/icons-vue'

import { getResumeDetailApi, deleteResumeApi, downloadResumeApi } from '../api/resume'
import { screeningCustomApi } from '../api/screening'
import { generateQuestionsApi } from '../api/interview_question'
import { getEvaluationHistoryApi } from '../api/evaluation'
import type { ApiResponse } from '../utils/request'

const router = useRouter()
const route = useRoute()

const resumeId = computed(() => Number(route.params.id))

const detail = reactive<any>({
  id: 0,
  candidate_name: '',
  phone: '',
  email: '',
  education: '',
  school: '',
  major: '',
  work_years: null,
  current_company: '',
  current_position: '',
  skills: [],
  work_experience: [],
  project_experience: [],
  education_experience: [],
  resume_summary: '',
  position_id: null,
  position_name: null,
  position: null,
  status: 1,
  status_name: '',
  file_name: '',
})

const loadingGen = ref(false)
const loadingEval = ref(false)

const defaultSummary =
  '该候选人具备一定的专业背景与项目经验，建议结合岗位要求重点关注其核心技能、项目负责内容与沟通协作能力。'

onMounted(async () => {
  await loadDetail()
})

function goList() {
  router.push(backPath.value)
}

const backPath = computed(() => (route.query.from === 'screening' ? '/screening' : '/resume'))
const backLabel = computed(() => (route.query.from === 'screening' ? '智能筛选' : '简历管理'))

async function loadDetail() {
  const resp = await getResumeDetailApi(resumeId.value)
  Object.assign(detail, resp.data.data || {})
}

const workExp = computed(() => (Array.isArray(detail.work_experience) ? detail.work_experience : []) as any[])
const projectExp = computed(() => (Array.isArray(detail.project_experience) ? detail.project_experience : []) as any[])
const eduExp = computed(() => (Array.isArray(detail.education_experience) ? detail.education_experience : []) as any[])

const cityText = computed(() => '—')

/** 学历 · 院校 · 专业 一行展示 */
const basicEduLine = computed(() => {
  const parts = [detail.education, detail.school, detail.major]
    .map((x: unknown) => (x == null ? '' : String(x).trim()))
    .filter(Boolean)
  return parts.length ? parts.join(' · ') : '—'
})

/** 学历行 + 工作年限（与原型「本科 · … · 5年工作经验」一致） */
const eduWorkLine = computed(() => {
  const base = basicEduLine.value
  if (detail.work_years != null && detail.work_years !== '') {
    const y = formatYears(detail.work_years)
    return y === '-' ? base : `${base} · ${y}工作经验`
  }
  return base
})

/** 关联岗位：兼容 position_name 或嵌套 position.name */
const positionDisplay = computed(() => {
  if (detail.position_name) return detail.position_name
  const p = detail.position
  if (p && typeof p === 'object' && p.name) return String(p.name)
  return '未关联'
})

function formatYears(v: any) {
  if (v === undefined || v === null) return '-'
  return `${v}年`
}

function statusText(s: number) {
  return s === 1 ? '待筛选' : s === 2 ? '初筛通过' : s === 3 ? '面试中' : s === 4 ? '已录用' : s === 5 ? '已淘汰' : '未知'
}

/** 与列表、原型一致的状态标签配色 */
function statusTagType(s: number): 'info' | 'success' | 'primary' | 'warning' | 'danger' {
  if (s === 2) return 'success'
  if (s === 3) return 'primary'
  if (s === 4) return 'warning'
  if (s === 5) return 'danger'
  return 'info'
}

function expTime(it: any) {
  const s = it?.start_date || ''
  const e = it?.end_date || ''
  if (!s && !e) return ''
  return `${s || ''} - ${e || ''}`.trim()
}

function eduTime(it: any) {
  const s = it?.start_date || ''
  const e = it?.end_date || ''
  if (!s && !e) return '—'
  return `${s || ''} - ${e || ''}`.trim()
}

function blobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

/** 解析后端可能以 JSON 字符串存储的列表字段 */
function parseStringList(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String).filter(Boolean)
  if (typeof v === 'string' && v.trim()) {
    try {
      const j = JSON.parse(v)
      return Array.isArray(j) ? j.map(String).filter(Boolean) : []
    } catch {
      return []
    }
  }
  return []
}

function formatEvalDate(v: unknown): string {
  if (v == null) return ''
  const s = String(v)
  return s.length >= 10 ? s.slice(0, 10) : s
}

/** 将评价历史格式化为中文段落 */
function formatEvaluationHistoryList(items: any[]): string {
  if (!Array.isArray(items) || !items.length) return '暂无结构化评价记录。'
  return items
    .map((ev, i) => {
      const lines: string[] = []
      lines.push(`──────── 评价记录 ${i + 1} ────────`)
      if (ev.interview_date) lines.push(`面试日期：${formatEvalDate(ev.interview_date)}`)
      if (ev.interviewer) lines.push(`面试官：${ev.interviewer}`)
      lines.push(`综合得分：${ev.total_score ?? '-'} 分`)
      if (ev.recommendation) lines.push(`系统录用建议：${ev.recommendation}`)
      lines.push(
        `维度评分 — 专业：${ev.professional_score ?? '-'}、逻辑：${ev.logic_score ?? '-'}、沟通：${ev.communication_score ?? '-'}、学习：${ev.learning_score ?? '-'}、协作：${ev.teamwork_score ?? '-'}、文化：${ev.culture_score ?? '-'}`,
      )
      if (ev.ai_comment) lines.push(`AI 总评：${ev.ai_comment}`)
      const strengths = parseStringList(ev.key_strengths)
      if (strengths.length) lines.push(`主要优势：${strengths.join('；')}`)
      const improve = parseStringList(ev.improvement_areas)
      if (improve.length) lines.push(`待改进点：${improve.join('；')}`)
      if (ev.hiring_suggestion) lines.push(`用人建议：${ev.hiring_suggestion}`)
      if (ev.professional_comment) lines.push(`专业维度点评：${ev.professional_comment}`)
      if (ev.logic_comment) lines.push(`逻辑维度点评：${ev.logic_comment}`)
      if (ev.communication_comment) lines.push(`沟通维度点评：${ev.communication_comment}`)
      if (ev.hr_comment) lines.push(`HR 补充：${ev.hr_comment}`)
      return lines.join('\n')
    })
    .join('\n\n')
}

/** 将智能筛选结果格式化为中文说明 */
function formatScreeningMatchFriendly(data: any): string {
  const results = data?.results
  if (!Array.isArray(results) || !results.length) {
    return '未检索到与当前描述相近的其他简历条目，或检索结果为空。'
  }
  const total = data?.total_matched ?? results.length
  const n = Math.min(8, results.length)
  const head = `根据当前简历摘要等信息，共命中 ${total} 条相近简历，以下为前 ${n} 条可读摘要：\n`
  const blocks = results.slice(0, n).map((r: any, i: number) => {
    const lines: string[] = []
    lines.push(`【${i + 1}】${r.candidate_name || '候选人'}（简历 ID：${r.resume_id ?? '-'}）`)
    const score = r.match_score ?? r.similarity
    lines.push(`匹配分：${score ?? '-'}${r.recommendation != null ? `｜推荐等级：${r.recommendation}` : ''}`)
    if (r.current_position || r.current_company) {
      lines.push(`现任：${r.current_position || '-'} · ${r.current_company || '-'}`)
    }
    const ma = r.match_analysis
    if (ma && typeof ma === 'object') {
      if (ma.overall_comment) lines.push(`整体评价：${ma.overall_comment}`)
      if (Array.isArray(ma.match_advantages) && ma.match_advantages.length) {
        lines.push(`匹配优势：${ma.match_advantages.join('；')}`)
      }
      if (Array.isArray(ma.match_weaknesses) && ma.match_weaknesses.length) {
        lines.push(`需关注：${ma.match_weaknesses.join('；')}`)
      }
      if (Array.isArray(ma.interview_suggestions) && ma.interview_suggestions.length) {
        lines.push(`面试建议：${ma.interview_suggestions.join('；')}`)
      }
    }
    return lines.join('\n')
  })
  return head + '\n' + blocks.join('\n\n')
}

/** 构造智能筛选 /custom 所需的 query 文本 */
function buildMatchQueryText() {
  const parts: string[] = []
  if (detail.resume_summary) parts.push(String(detail.resume_summary))
  if (detail.current_position) parts.push(`当前职位：${detail.current_position}`)
  if (detail.current_company) parts.push(`当前公司：${detail.current_company}`)
  if (detail.education) parts.push(`学历：${detail.education}`)
  if (detail.school) parts.push(`院校：${detail.school}`)
  if (detail.major) parts.push(`专业：${detail.major}`)
  if (detail.work_years != null) parts.push(`工作年限：${detail.work_years}年`)
  if (Array.isArray(detail.skills) && detail.skills.length) parts.push(`技能：${detail.skills.join('、')}`)
  if (workExp.value.length) {
    const wx = workExp.value
      .map((w: any) => `${w.company || ''} ${w.position || ''} ${w.description || ''}`.trim())
      .filter(Boolean)
      .join('\n')
    if (wx) parts.push(`工作经历：\n${wx}`)
  }
  return parts.join('\n') || '简历匹配'
}

async function onGenerateQuestions() {
  if (loadingGen.value) return
  loadingGen.value = true
  try {
    const payload = detail.position_id
      ? {
          mode: 'mixed',
          resume_id: resumeId.value,
          position_id: detail.position_id,
          question_types: ['technical', 'behavioral', 'situational', 'open'],
          difficulty: 'middle',
          count: 10,
          with_answer: true,
        }
      : {
          mode: 'resume',
          resume_id: resumeId.value,
          question_types: ['technical', 'behavioral', 'situational', 'open'],
          difficulty: 'middle',
          count: 10,
          with_answer: true,
        }
    await generateQuestionsApi(payload)
    ElMessage.success('面试题已生成，可前往「面试题生成」模块查看列表')
  } catch {
    // 错误提示由拦截器处理
  } finally {
    loadingGen.value = false
  }
}

async function onSmartEvaluation() {
  if (loadingEval.value) return
  loadingEval.value = true
  try {
    const histResp = await getEvaluationHistoryApi(resumeId.value)
    const histBody = histResp.data as ApiResponse<any>
    let histText = ''
    if (histBody.code === 0 && Array.isArray(histBody.data) && histBody.data.length) {
      histText = formatEvaluationHistoryList(histBody.data)
    } else if (histBody.code === 404) {
      histText =
        '暂无结构化面试评价记录。常见原因：尚未关联面试录音、或录音尚未生成 AI 评价。有数据后将自动展示各维度得分与文字点评。'
    } else if (histBody.code !== 0) {
      histText = histBody.message || '评价历史暂不可用。'
    } else {
      histText = '暂无评价记录。'
    }

    let matchText = '相近简历检索失败，请稍后再试。'
    try {
      const matchResp = await screeningCustomApi({
        query: buildMatchQueryText(),
        top_n: 15,
        filters: null,
      })
      const matchData = matchResp.data?.data as any
      matchText = formatScreeningMatchFriendly(matchData)
    } catch {
      matchText = '相近简历检索暂不可用（网络或服务异常），请稍后再试。'
    }

    const content = `一、面试评价历史\n\n${histText}\n\n二、相近简历检索（供参考）\n\n${matchText}`
    await ElMessageBox.alert(content, '智能评价', {
      confirmButtonText: '知道了',
      customClass: 'smart-eval-dialog',
    })
  } catch {
    // 用户关闭弹窗等
  } finally {
    loadingEval.value = false
  }
}

async function onDownload() {
  try {
    const resp = await downloadResumeApi(resumeId.value)
    const name = detail.file_name || `resume_${resumeId.value}`
    blobDownload(resp.data as Blob, name)
  } catch {
    ElMessage.error('下载失败')
  }
}

async function onDelete() {
  await ElMessageBox.confirm(`确认删除简历「${detail.candidate_name || ''}」吗？`, '提示', {
    type: 'warning',
    confirmButtonText: '删除',
    cancelButtonText: '取消',
  })
  await deleteResumeApi(resumeId.value)
  ElMessage.success('删除成功')
  router.push('/resume')
}
</script>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.crumb-link {
  color: #409eff;
  cursor: pointer;
}

.main-row {
  align-items: flex-start;
}

.section-row {
  margin-top: 0;
}

.right {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.sticky-wrap {
  position: sticky;
  top: 20px;
}

.card {
  border-radius: 8px;
}

.card--basic :deep(.el-card__body) {
  padding-top: 16px;
}

.h-fill {
  min-height: 220px;
}

.base {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}

.base-right {
  flex: 1;
  min-width: 0;
}

.name {
  font-size: 24px;
  font-weight: 800;
  color: #303133;
}

.pos-line {
  margin-top: 4px;
  color: #606266;
  font-size: 14px;
}

.edu-line {
  margin-top: 6px;
  color: #606266;
  font-size: 14px;
}

.tag-row {
  margin-top: 12px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.status-chip {
  font-weight: 600;
}

.skill-chip {
  border-radius: 999px;
}

.desc {
  margin-top: 14px;
}

.card-title {
  font-weight: 800;
  color: #303133;
}

.card-title--inline {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.title-icon {
  font-size: 18px;
  color: #409eff;
}

.action-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.action-grid :deep(.el-button) {
  width: 100%;
  margin: 0;
}

.hint {
  margin-top: 10px;
  font-size: 12px;
  color: #909399;
  line-height: 1.5;
}

.summary {
  background: #f5f7fa;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 12px;
  line-height: 1.7;
  color: #303133;
  min-height: 120px;
}

.tl-title {
  font-weight: 700;
  color: #303133;
}

.tl-sub {
  margin-top: 4px;
  color: #606266;
  font-size: 13px;
}

.tl-desc {
  margin-top: 6px;
  color: #606266;
  font-size: 13px;
  line-height: 1.7;
  white-space: pre-wrap;
}

.kv {
  margin: 6px 0;
  color: #606266;
}

.k {
  color: #909399;
}

.edu {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.edu-item {
  padding: 10px 12px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
}

.edu-main {
  font-weight: 700;
  color: #303133;
}

.edu-sub {
  margin-top: 4px;
  color: #606266;
  font-size: 13px;
}
</style>

<style>
/* MessageBox 内容区换行与可读宽度 */
.smart-eval-dialog .el-message-box__message {
  white-space: pre-wrap;
  max-height: 60vh;
  overflow-y: auto;
  text-align: left;
  line-height: 1.65;
}
</style>
