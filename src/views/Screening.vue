<template>
  <div class="page">
    <h2 class="title">智能简历筛选</h2>

    <el-row :gutter="20" class="main-row">
      <!-- 左侧：筛选条件配置 -->
      <el-col :span="8" :xs="24">
        <div class="left-col">
          <!-- 卡片0：筛选模式（二选一） -->
          <el-card class="card" shadow="never">
            <template #header>
              <div class="card-header">
                <span>筛选模式</span>
              </div>
            </template>
            <el-radio-group v-model="mode" class="mode-radio" @change="onModeChange">
              <el-radio-button value="position">按岗位筛选</el-radio-button>
              <el-radio-button value="custom">自定义要求筛选</el-radio-button>
            </el-radio-group>
            <div class="mode-hint">岗位选择与自定义要求为二选一。</div>
          </el-card>

          <!-- 卡片1：岗位选择（required） -->
          <el-card v-if="mode === 'position'" class="card" shadow="never">
            <template #header>
              <div class="card-header">
                <span>岗位选择（必选）</span>
              </div>
            </template>

            <el-select
              v-model="form.positionId"
              filterable
              placeholder="请选择目标岗位"
              style="width: 100%"
              @change="onPositionChange"
            >
              <el-option v-for="p in positions" :key="p.id" :label="p.position_name" :value="p.id" />
            </el-select>

            <div v-if="jdSummary" class="jd">
              <div class="jd-title">JD摘要</div>
              <div class="jd-text">{{ jdSummary }}</div>
            </div>
            <div v-else class="jd-hint">选择岗位后将显示前 200 字 JD 摘要</div>
          </el-card>

          <!-- 卡片2：筛选数量 -->
          <el-card class="card" shadow="never">
            <template #header>
              <div class="card-header">
                <span>筛选数量</span>
              </div>
            </template>

            <div class="slider-row">
              <div class="slider-label">返回 Top N</div>
              <div class="slider-value">{{ form.topN }}</div>
            </div>
            <el-slider
              v-model="form.topN"
              :min="5"
              :max="50"
              :step="5"
              show-input
            />
          </el-card>

          <!-- 卡片3：附加条件（可选） -->
          <el-card class="card" shadow="never">
            <template #header>
              <div class="card-header">
                <span>附加条件（可选）</span>
              </div>
            </template>

            <el-collapse accordion>
              <el-collapse-item title="更多筛选" name="more">
                <div class="form-grid">
                  <div class="form-item">
                    <div class="form-item-label">最低学历</div>
                    <el-select
                      v-model="form.minEducation"
                      clearable
                      placeholder="不限"
                      style="width: 100%"
                    >
                      <el-option label="大专" value="大专" />
                      <el-option label="本科" value="本科" />
                      <el-option label="硕士" value="硕士" />
                      <el-option label="博士" value="博士" />
                    </el-select>
                  </div>

                  <div class="form-item">
                    <div class="form-item-label">最少工作年限</div>
                    <el-input-number
                      v-model="form.minWorkYears"
                      :min="0"
                      :max="30"
                      :step="1"
                      clearable
                      style="width: 100%"
                      placeholder="不限"
                    />
                  </div>

                  <div class="form-item">
                    <div class="form-item-label">必须技能</div>
                    <el-select
                      v-model="form.requiredSkills"
                      multiple
                      allow-create
                      filterable
                      placeholder="可输入并选择技能"
                      style="width: 100%"
                      clearable
                    />
                  </div>
                </div>
              </el-collapse-item>
            </el-collapse>
          </el-card>

          <!-- 卡片4：自定义要求（required when mode=custom） -->
          <el-card v-if="mode === 'custom'" class="card" shadow="never">
            <template #header>
              <div class="card-header">
                <span>自定义要求（必填）</span>
              </div>
            </template>
            <el-input
              v-model="form.customQuery"
              type="textarea"
              :rows="3"
              placeholder="输入额外筛选要求，如：有电商行业经验优先"
            />
          </el-card>

          <el-button
            type="primary"
            size="large"
            block
            :loading="loading"
            :disabled="startDisabled"
            @click="onStart"
          >
            开始筛选
          </el-button>
        </div>
      </el-col>

      <!-- 右侧：筛选结果展示 -->
      <el-col :span="16" :xs="24">
        <div class="right-col">
          <div v-if="loading && hasSearched" class="loading-wrap">
            <el-skeleton :rows="4" animated class="loading-skeleton" />
            <div class="loading-title">AI正在智能匹配中...</div>
          </div>

          <div v-else>
            <el-alert
              v-if="hasSearched"
              :title="`共匹配到 ${totalMatched} 份简历`"
              type="info"
              show-icon
            />

            <div v-if="!hasSearched" class="empty-wrap">
              <el-empty description="请选择岗位并点击开始筛选" />
            </div>

            <div v-else-if="hasSearched && !loading && results.length === 0" class="empty-wrap">
              <el-empty description="未找到匹配的简历" />
            </div>

            <div v-else class="results">
              <el-card
                v-for="(r, idx) in results"
                :key="rKey(r, idx)"
                class="result-card"
                shadow="never"
              >
                <template #header>
                  <div class="result-header">
                    <div class="result-left">
                      <div class="candidate-name" :title="safeText(r.candidate_name)">{{ safeText(r.candidate_name, '-') }}</div>
                      <div class="candidate-meta">
                        <span class="meta-item">学历：{{ safeText(r.education, '—') }}</span>
                        <span class="meta-item">工作年限：{{ formatYears(r.work_years) }}</span>
                        <span class="meta-item">当前职位：{{ safeText(r.current_position, '—') }}</span>
                      </div>
                    </div>
                    <div class="result-right">
                      <el-progress
                        type="circle"
                        :percentage="scorePercent(r)"
                        :width="60"
                        :stroke-width="6"
                        :color="progressColor(scorePercent(r))"
                      />
                      <el-tag :type="recommendTagType(scorePercent(r))" effect="plain" class="rec-tag">
                        {{ recommendTagText(scorePercent(r)) }}
                      </el-tag>
                    </div>
                  </div>
                </template>

                <el-collapse accordion class="collapse">
                  <el-collapse-item title="查看匹配详情" name="detail">
                    <div class="tags-section">
                      <div class="section-title">匹配优势</div>
                      <ul v-if="(r.match_advantages || []).length" class="list">
                        <li v-for="(a, i2) in r.match_advantages || []" :key="`a-${i2}`" class="list-item">
                          <el-tag type="success" effect="plain" size="small" class="list-tag">优势</el-tag>
                          <span class="list-text">{{ a }}</span>
                        </li>
                      </ul>
                      <div v-else class="muted">暂无优势</div>
                    </div>

                    <div class="tags-section">
                      <div class="section-title">匹配短板</div>
                      <ul v-if="(r.match_weaknesses || []).length" class="list">
                        <li v-for="(b, i2) in r.match_weaknesses || []" :key="`b-${i2}`" class="list-item">
                          <el-tag type="warning" effect="plain" size="small" class="list-tag">短板</el-tag>
                          <span class="list-text">{{ b }}</span>
                        </li>
                      </ul>
                      <div v-else class="muted">暂无短板</div>
                    </div>

                    <div class="analysis">
                      <div class="section-title">AI综合评语</div>
                      <div class="analysis-text">{{ safeText(r.ai_summary, '暂无评语') }}</div>
                    </div>
                  </el-collapse-item>
                </el-collapse>

                <div class="op">
                  <el-button-group>
                    <el-button size="small" @click="goDetail(r)">查看详情</el-button>
                    <el-button size="small" :loading="genLoadingIds.has(r.resume_id || -1)" @click="genQuestions(r)">
                      生成面试题
                    </el-button>
                    <el-button size="small" type="success" @click="markOne(r.resume_id, true)">
                      标记通过
                    </el-button>
                    <el-button size="small" type="danger" @click="markOne(r.resume_id, false)">
                      标记不通过
                    </el-button>
                  </el-button-group>
                </div>
              </el-card>
            </div>
          </div>

          <!-- loading && !hasSearched 时一般不会出现，因为点击“开始筛选”会同步设置 hasSearched -->
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'

import { getPositionDetailApi, getPositionListApi, type PositionItem } from '../api/position'
import { batchMarkApi, screeningCustomApi, screeningMatchApi, type ScreeningMatchRequest } from '../api/screening'
import { generateQuestionsApi } from '../api/interview_question'

import { useRouter } from 'vue-router'

const router = useRouter()

const STORAGE_KEY = 'screening_state_v1'

type MatchedResult = {
  resume_id?: number
  candidate_name?: string
  education?: string
  work_years?: number | null
  current_position?: string
  match_score?: number | null
  similarity?: number | null
  recommendation?: string
  match_analysis?: {
    match_advantages?: string[]
    match_weaknesses?: string[]
    overall_comment?: string
    interview_suggestions?: string[]
  } | null
  // 为了模板更好渲染，前端做了归一化字段：
  match_advantages?: string[]
  match_weaknesses?: string[]
  ai_summary?: string
  position_id?: number | null
}

const positions = ref<PositionItem[]>([])
const jdSummary = ref('')

const loading = ref(false)
const hasSearched = ref(false)

const totalMatched = ref(0)
const results = ref<MatchedResult[]>([])

const genLoadingIds = ref<Set<number>>(new Set())

const mode = ref<'position' | 'custom'>('position')

const form = reactive<{
  positionId: number | null
  topN: number
  minEducation: string | null
  minWorkYears: number | null
  requiredSkills: string[]
  customQuery: string
}>({
  positionId: null,
  topN: 10,
  minEducation: null,
  minWorkYears: null,
  requiredSkills: [],
  customQuery: '',
})

const startDisabled = computed(() => {
  if (loading.value) return true
  if (mode.value === 'position') return !form.positionId
  return !safeText(form.customQuery, '').trim()
})

function safeText(v: unknown, fallback = ''): string {
  if (v === undefined || v === null) return fallback
  const s = String(v)
  return s.trim() ? s : fallback
}

function rKey(r: MatchedResult, idx: number) {
  return r.resume_id ?? `${idx}-${safeText(r.candidate_name, 'cand')}`
}

function formatYears(v: unknown) {
  if (v === undefined || v === null) return '—'
  if (v === 0) return '0年'
  return `${v}年`
}

function scorePercent(r: MatchedResult) {
  const ms = r.match_score
  if (typeof ms === 'number') return clampInt(ms, 0, 100)
  const sim = r.similarity
  if (typeof sim === 'number') {
    const p = Math.round(sim * 100)
    return clampInt(p, 0, 100)
  }
  return 0
}

function clampInt(n: number, min: number, max: number) {
  if (Number.isNaN(n)) return min
  return Math.max(min, Math.min(max, Math.round(n)))
}

function progressColor(score: number) {
  if (score >= 90) return '#67c23a' // 绿色
  if (score >= 70) return '#409eff' // 蓝色
  if (score >= 60) return '#909399' // 灰色
  return '#f56c6c' // 红色
}

function recommendTagType(score: number) {
  if (score >= 90) return 'success'
  if (score >= 70) return 'primary'
  if (score >= 55) return 'info'
  return 'danger'
}

function recommendTagText(score: number) {
  if (score >= 90) return '强烈推荐'
  if (score >= 70) return '推荐'
  if (score >= 55) return '一般'
  return '不推荐'
}

function buildFilters() {
  const requiredSkills = Array.isArray(form.requiredSkills) ? form.requiredSkills.filter(Boolean) : []
  const hasAny =
    Boolean(form.minEducation) || form.minWorkYears != null || requiredSkills.length > 0

  if (!hasAny) return null

  return {
    min_education: form.minEducation ?? null,
    min_work_years: form.minWorkYears ?? null,
    required_skills: requiredSkills,
  }
}

async function onPositionChange() {
  jdSummary.value = ''
  if (!form.positionId) return
  try {
    const resp = await getPositionDetailApi(form.positionId)
    const detail = resp.data?.data
    const jd = safeText((detail as any)?.job_description, '')
    jdSummary.value = jd ? (jd.length > 200 ? `${jd.slice(0, 200)}...` : jd) : ''
  } catch {
    // JD 拉取失败不影响筛选，兜底为空字符串
    jdSummary.value = ''
  }
}

function onModeChange() {
  // 二选一：切换模式时清理另一侧输入，避免同时存在
  jdSummary.value = ''
  if (mode.value === 'custom') {
    form.positionId = null
  } else {
    form.customQuery = ''
  }
  saveState()
}

function normalizeMatchResult(raw: any): MatchedResult {
  const ma = raw?.match_analysis ?? null
  const advantages = Array.isArray(ma?.match_advantages) ? ma.match_advantages : []
  const weaknesses = Array.isArray(ma?.match_weaknesses) ? ma.match_weaknesses : []
  const overallFromOverall = safeText(ma?.overall_comment, '')
  const overallFromSuggestions = Array.isArray(ma?.interview_suggestions)
    ? ma.interview_suggestions.join('；')
    : safeText(ma?.interview_suggestions, '')
  const overall = overallFromOverall || overallFromSuggestions

  return {
    resume_id: raw?.resume_id,
    candidate_name: raw?.candidate_name,
    education: raw?.education,
    work_years: raw?.work_years,
    current_position: raw?.current_position,
    match_score: raw?.match_score ?? null,
    similarity: raw?.similarity ?? null,
    recommendation: raw?.recommendation,
    match_analysis: ma,
    position_id: raw?.position_id ?? null,
    match_advantages: advantages,
    match_weaknesses: weaknesses,
    ai_summary: overall || safeText(raw?.ai_comment, '') || '',
  }
}

function extractBody(resp: any): any {
  // 统一兼容不同后端封装形态：resp.data.data 或 resp.data
  return resp?.data?.data ?? resp?.data ?? {}
}

function saveState() {
  try {
    const payload = {
      mode: mode.value,
      form: {
        positionId: form.positionId,
        topN: form.topN,
        minEducation: form.minEducation,
        minWorkYears: form.minWorkYears,
        requiredSkills: form.requiredSkills,
        customQuery: form.customQuery,
      },
      hasSearched: hasSearched.value,
      totalMatched: totalMatched.value,
      results: results.value,
    }
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  } catch {
    // ignore
  }
}

function restoreState() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const s = JSON.parse(raw)
    if (s?.mode === 'custom' || s?.mode === 'position') mode.value = s.mode
    if (s?.form) {
      form.positionId = s.form.positionId ?? null
      form.topN = typeof s.form.topN === 'number' ? s.form.topN : 10
      form.minEducation = s.form.minEducation ?? null
      form.minWorkYears = s.form.minWorkYears ?? null
      form.requiredSkills = Array.isArray(s.form.requiredSkills) ? s.form.requiredSkills : []
      form.customQuery = s.form.customQuery ?? ''
    }
    hasSearched.value = Boolean(s?.hasSearched)
    totalMatched.value = typeof s?.totalMatched === 'number' ? s.totalMatched : 0
    results.value = Array.isArray(s?.results) ? s.results : []
  } catch {
    // ignore
  }
}

async function onStart() {
  if (mode.value === 'position' && !form.positionId) return ElMessage.warning('请选择目标岗位后再开始筛选')
  if (mode.value === 'custom' && !safeText(form.customQuery, '').trim()) return ElMessage.warning('请输入自定义要求后再开始筛选')
  if (loading.value) return

  loading.value = true
  hasSearched.value = true
  results.value = []
  totalMatched.value = 0
  saveState()

  try {
    const filters = buildFilters()
    const base: Omit<ScreeningMatchRequest, 'position_id' | 'query'> = {
      top_n: form.topN,
      filters,
    }

    let resp: any
    const customText = safeText(form.customQuery, '').trim()
    if (mode.value === 'custom') {
      resp = await screeningCustomApi({
        ...base,
        query: customText,
      })
    } else {
      resp = await screeningMatchApi({
        ...base,
        position_id: form.positionId,
      })
    }

    const body = extractBody(resp)
    const list = Array.isArray(body?.results) ? body.results : []
    const total = typeof body?.total_matched === 'number' ? body.total_matched : list.length

    results.value = list.map(normalizeMatchResult)
    totalMatched.value = total || 0
    saveState()
  } catch {
    // 接口异常时兜底：不让页面崩溃
    results.value = []
    totalMatched.value = 0
    saveState()
  } finally {
    loading.value = false
  }
}

function goDetail(r: MatchedResult) {
  const id = r.resume_id
  if (!id) {
    ElMessage.warning('未找到该候选人的简历ID，无法跳转')
    return
  }
  saveState()
  router.push({ path: `/resume/detail/${id}`, query: { from: 'screening' } })
}

async function genQuestions(r: MatchedResult) {
  const resumeId = r.resume_id
  if (!resumeId) {
    ElMessage.warning('未找到简历ID，无法生成面试题')
    return
  }
  try {
    genLoadingIds.value.add(resumeId)
    ElMessage.info('正在生成面试题...')
    const pid = form.positionId || r.position_id || null
    const payload = pid
      ? {
          mode: 'mixed',
          resume_id: resumeId,
          position_id: pid,
          question_types: ['technical', 'behavioral', 'situational', 'open'],
          difficulty: 'middle',
          count: 10,
          with_answer: true,
        }
      : {
          mode: 'resume',
          resume_id: resumeId,
          question_types: ['technical', 'behavioral', 'situational', 'open'],
          difficulty: 'middle',
          count: 10,
          with_answer: true,
        }
    await generateQuestionsApi(payload as any)
    ElMessage.success('面试题已生成，可前往「面试题生成」模块查看')
  } catch {
    // 生成失败不影响筛选结果展示
    ElMessage.error('生成面试题失败，请稍后重试')
  } finally {
    genLoadingIds.value.delete(resumeId)
  }
}

async function markOne(resumeId: number | undefined, pass: boolean) {
  if (!resumeId) return
  const status = pass ? 2 : 5
  try {
    loading.value = true
    await batchMarkApi([resumeId], status)
    ElMessage.success(pass ? '标记通过成功' : '标记不通过成功')
    // 本页移除该条结果，避免“空出一块”的错觉
    results.value = results.value.filter((x) => x.resume_id !== resumeId)
    totalMatched.value = Math.max(0, totalMatched.value - 1)
    saveState()
  } catch {
    ElMessage.error('标记失败，请稍后重试')
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  restoreState()
  try {
    const resp = await getPositionListApi({ page: 1, page_size: 200 })
    const list = resp.data?.data?.list
    positions.value = Array.isArray(list) ? list : []
  } catch {
    positions.value = []
  }

  // 恢复岗位 JD 摘要
  if (mode.value === 'position' && form.positionId) {
    await onPositionChange()
  }
})
</script>

<style scoped>
.page {
  padding: 12px 8px 22px;
}

.title {
  margin: 0 0 12px;
  font-size: 18px;
  font-weight: 800;
  color: #303133;
}

.main-row {
  align-items: flex-start;
}

.left-col {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.mode-radio {
  width: 100%;
}

.mode-hint {
  margin-top: 10px;
  font-size: 12px;
  color: #909399;
}

.right-col {
  min-height: 560px;
}

.card {
  border-radius: 8px;
}

.card-header {
  font-weight: 800;
  color: #303133;
}

.jd {
  margin-top: 12px;
  padding: 10px 10px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  background: #fafafa;
}

.jd-title {
  font-weight: 700;
  color: #303133;
  font-size: 13px;
}

.jd-text {
  margin-top: 6px;
  color: #606266;
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.jd-hint {
  margin-top: 12px;
  color: #909399;
  font-size: 12px;
}

.slider-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 6px;
}

.slider-label {
  color: #606266;
  font-weight: 600;
}

.slider-value {
  color: #303133;
  font-weight: 800;
}

.form-grid {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.form-item-label {
  font-weight: 700;
  font-size: 12px;
  color: #303133;
  margin-bottom: 6px;
}

.empty-wrap {
  margin-top: 18px;
}

.results {
  display: flex;
  flex-direction: column;
  gap: 12px; /* 结果卡片之间间距12px */
}

.result-card {
  border-radius: 8px;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.result-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.06);
}

.result-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.result-left {
  min-width: 0;
}

.candidate-name {
  font-size: 20px;
  font-weight: 800;
  color: #303133;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.candidate-meta {
  margin-top: 4px;
  display: flex;
  gap: 10px;
  flex-wrap: nowrap;
  overflow: hidden;
}

.meta-item {
  color: #606266;
  font-size: 12px;
  white-space: nowrap;
}

.result-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
}

.rec-tag {
  margin-top: -2px;
}

.collapse {
  margin-top: 8px;
}

.tags-section {
  margin-bottom: 10px;
}

.section-title {
  font-weight: 800;
  color: #303133;
  margin-bottom: 8px;
  font-size: 13px;
}

.analysis {
  margin-top: 4px;
}

.analysis-text {
  color: #606266;
  line-height: 1.6;
  font-size: 13px;
  white-space: pre-wrap;
}

.muted {
  color: #909399;
  font-size: 13px;
}

.op {
  margin-top: 12px;
}

.loading-wrap {
  min-height: 420px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  gap: 12px;
  width: 100%;
  color: #606266;
}

.loading-skeleton {
  width: 100%;
  max-width: 720px;
}

.loading-title {
  font-weight: 800;
}

.list {
  margin: 0;
  padding-left: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.list-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.list-tag {
  flex: 0 0 auto;
}

.list-text {
  flex: 1;
  min-width: 0;
  color: #606266;
  font-size: 13px;
  line-height: 1.6;
  white-space: pre-wrap;
}
</style>

