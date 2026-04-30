<template>
  <div class="page">
    <h2 class="title">面试题智能生成</h2>

    <!-- 上方：生成配置区 -->
    <el-card class="card" shadow="never">
      <template #header>
        <div class="card-title">生成配置</div>
      </template>

      <div class="mode-row">
        <div class="mode-label">生成方式：</div>
        <el-radio-group v-model="form.mode" size="large" @change="onModeChange">
          <el-radio-button value="position">基于岗位</el-radio-button>
          <el-radio-button value="resume">基于简历</el-radio-button>
          <el-radio-button value="mixed">
            岗位+简历
            <el-tag type="success" size="small" class="rec-tag">推荐</el-tag>
          </el-radio-button>
        </el-radio-group>
      </div>

      <el-row :gutter="12" class="select-row">
        <el-col v-if="needPosition" :span="12" :xs="24">
          <div class="field-label">选择岗位</div>
          <el-select v-model="form.positionId" filterable clearable placeholder="请选择岗位" style="width: 100%">
            <el-option v-for="p in positions" :key="p.id" :label="p.position_name" :value="p.id" />
          </el-select>
        </el-col>
        <el-col v-if="needResume" :span="12" :xs="24">
          <div class="field-label">选择候选人</div>
          <el-select v-model="form.resumeId" filterable clearable placeholder="请选择候选人" style="width: 100%">
            <el-option
              v-for="r in resumes"
              :key="r.id"
              :label="r.candidate_name"
              :value="r.id"
            />
          </el-select>
        </el-col>
      </el-row>

      <el-form inline class="cfg-form">
        <el-form-item label="题目类型">
          <el-checkbox-group v-model="form.questionTypes">
            <el-checkbox label="technical">技术类</el-checkbox>
            <el-checkbox label="behavioral">行为类</el-checkbox>
            <el-checkbox label="situational">情景类</el-checkbox>
            <el-checkbox label="open">开放类</el-checkbox>
          </el-checkbox-group>
        </el-form-item>

        <el-form-item label="难度等级">
          <el-radio-group v-model="form.difficulty">
            <el-radio value="junior">初级</el-radio>
            <el-radio value="middle">中级</el-radio>
            <el-radio value="senior">高级</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="题目数量">
          <el-input-number v-model="form.count" :min="3" :max="20" :step="1" />
        </el-form-item>

        <el-form-item label="参考答案">
          <el-switch v-model="form.withAnswer" />
        </el-form-item>

        <el-form-item>
          <el-button
            type="primary"
            size="large"
            :icon="MagicStick"
            :loading="generating"
            :disabled="startDisabled"
            @click="onGenerate"
          >
            开始生成
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 下方：生成结果区 -->
    <el-card class="card" shadow="never">
      <template #header>
        <div class="card-title">生成结果</div>
      </template>

      <div v-if="generating" class="loading-wrap">
        <el-skeleton :rows="Math.min(form.count, 10)" animated class="loading-skeleton" />
        <div class="loading-title">AI正在生成面试题...</div>
      </div>

      <div v-else-if="questions.length === 0" class="empty-wrap">
        <el-empty description="请先配置参数并点击开始生成" />
      </div>

      <div v-else>
        <el-tabs v-model="activeTab">
          <el-tab-pane
            v-for="t in tabDefs"
            :key="t.key"
            :name="t.key"
            :label="`${t.label}（${grouped[t.key].length}）`"
          >
            <div class="q-list">
              <el-card v-for="(q, idx) in grouped[t.key]" :key="q.id" shadow="hover" class="q-card">
                <div class="q-head">
                  <div class="q-left">
                    <span class="q-index">题目 {{ idx + 1 }}</span>
                    <el-tag :type="difficultyTagType(q.difficulty)" size="small">{{ difficultyText(q.difficulty) }}</el-tag>
                  </div>
                  <div class="q-actions">
                    <el-button link :icon="Edit" @click="openEdit(q)">编辑</el-button>
                    <el-button link type="danger" :icon="Delete" @click="onDelete(q)">删除</el-button>
                    <el-button link :icon="CopyDocument" @click="copyQuestion(q)">复制题目</el-button>
                  </div>
                </div>

                <div class="q-content">{{ q.question_content }}</div>

                <el-collapse class="q-collapse">
                  <el-collapse-item title="查看参考答案" name="ans">
                    <div class="q-text">{{ q.reference_answer || '暂无参考答案' }}</div>
                  </el-collapse-item>
                  <el-collapse-item title="评分要点" name="points">
                    <ol v-if="q.scoring_points_list.length" class="points">
                      <li v-for="(p, i2) in q.scoring_points_list" :key="i2">{{ p }}</li>
                    </ol>
                    <div v-else class="muted">暂无评分要点</div>
                  </el-collapse-item>
                </el-collapse>
              </el-card>
            </div>
          </el-tab-pane>
        </el-tabs>

        <div class="footer-bar">
          <el-button @click="onRegenerate">重新生成</el-button>
          <div class="footer-right">
            <el-button type="primary" :loading="saving" :disabled="!questions.length" @click="onSaveToBank">
              保存到题库
            </el-button>
            <el-button :disabled="!questions.length" @click="onExportWord">导出为Word</el-button>
          </div>
        </div>
      </div>
    </el-card>

    <!-- 编辑题目对话框 -->
    <el-dialog v-model="edit.visible" title="编辑题目" width="640px">
      <el-form label-width="90px">
        <el-form-item label="题目类型">
          <el-select v-model="edit.model.question_type" style="width: 100%">
            <el-option label="技术类" value="technical" />
            <el-option label="行为类" value="behavioral" />
            <el-option label="情景类" value="situational" />
            <el-option label="开放类" value="open" />
          </el-select>
        </el-form-item>
        <el-form-item label="难度等级">
          <el-select v-model="edit.model.difficulty" style="width: 100%">
            <el-option label="初级" value="junior" />
            <el-option label="中级" value="middle" />
            <el-option label="高级" value="senior" />
          </el-select>
        </el-form-item>
        <el-form-item label="题目内容">
          <el-input v-model="edit.model.question_content" type="textarea" :rows="4" />
        </el-form-item>
        <el-form-item label="参考答案">
          <el-input v-model="edit.model.reference_answer" type="textarea" :rows="4" />
        </el-form-item>
        <el-form-item label="评分要点">
          <el-input v-model="edit.scoringPointsText" type="textarea" :rows="3" placeholder="每行一个要点" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="edit.visible = false">取消</el-button>
        <el-button type="primary" :loading="edit.saving" @click="saveEdit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { CopyDocument, Delete, Edit, MagicStick } from '@element-plus/icons-vue'

import { getPositionListApi, type PositionItem } from '../api/position'
import { getResumeListApi, type ResumeListItem } from '../api/resume'
import {
  deleteQuestionApi,
  generateQuestionsApi,
  saveQuestionsToBankApi,
  updateQuestionApi,
} from '../api/interview_question'

type Q = {
  id: number
  question_type: 'technical' | 'behavioral' | 'situational' | 'open' | string
  difficulty: 'junior' | 'middle' | 'senior' | string
  question_content: string
  reference_answer: string
  scoring_points_list: string[]
}

const STORAGE_KEY = 'question_generate_state_v1'

const positions = ref<PositionItem[]>([])
const resumes = ref<ResumeListItem[]>([])

const generating = ref(false)
const saving = ref(false)

const activeTab = ref<'technical' | 'behavioral' | 'situational' | 'open'>('technical')
const questions = ref<Q[]>([])

const form = reactive({
  mode: 'mixed' as 'position' | 'resume' | 'mixed',
  positionId: null as number | null,
  resumeId: null as number | null,
  questionTypes: ['technical', 'behavioral'] as string[],
  difficulty: 'middle' as 'junior' | 'middle' | 'senior',
  count: 5,
  withAnswer: true,
})

const needPosition = computed(() => form.mode === 'position' || form.mode === 'mixed')
const needResume = computed(() => form.mode === 'resume' || form.mode === 'mixed')

const startDisabled = computed(() => {
  if (generating.value) return true
  if (!form.questionTypes.length) return true
  if (needPosition.value && !form.positionId) return true
  if (needResume.value && !form.resumeId) return true
  return false
})

const tabDefs = [
  { key: 'technical', label: '技术类' },
  { key: 'behavioral', label: '行为类' },
  { key: 'situational', label: '情景类' },
  { key: 'open', label: '开放类' },
] as const

const grouped = computed(() => {
  const g: Record<string, Q[]> = { technical: [], behavioral: [], situational: [], open: [] }
  for (const q of questions.value) {
    const k = g[q.question_type] ? q.question_type : 'technical'
    g[k].push(q)
  }
  return g as Record<(typeof tabDefs)[number]['key'], Q[]>
})

function difficultyText(v: string) {
  return v === 'junior' ? '初级' : v === 'middle' ? '中级' : v === 'senior' ? '高级' : '未知'
}
function difficultyTagType(v: string) {
  if (v === 'junior') return 'success'
  if (v === 'middle') return 'warning'
  if (v === 'senior') return 'danger'
  return 'info'
}

function parseScoringPoints(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String).filter((x) => x.trim())
  if (typeof v === 'string') {
    const s = v.trim()
    if (!s) return []
    // 尝试 JSON
    try {
      const j = JSON.parse(s)
      if (Array.isArray(j)) return j.map(String).filter((x) => x.trim())
    } catch {
      // 按行拆
    }
    return s.split(/\r?\n/).map((x) => x.trim()).filter(Boolean)
  }
  return []
}

function normalizeQuestion(it: any): Q {
  const id = Number(it?.id || Date.now() + Math.floor(Math.random() * 1000))
  return {
    id,
    question_type: String(it?.question_type ?? it?.type ?? 'technical'),
    difficulty: String(it?.difficulty ?? 'middle'),
    question_content: String(it?.question_content ?? it?.question ?? ''),
    reference_answer: String(it?.reference_answer ?? ''),
    scoring_points_list: parseScoringPoints(it?.scoring_points),
  }
}

function saveState() {
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        form,
        activeTab: activeTab.value,
        questions: questions.value,
      }),
    )
  } catch {
    // ignore
  }
}

function restoreState() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return
    const s = JSON.parse(raw)
    if (s?.form) Object.assign(form, s.form)
    if (s?.activeTab) activeTab.value = s.activeTab
    if (Array.isArray(s?.questions)) questions.value = s.questions
  } catch {
    // ignore
  }
}

function onModeChange() {
  if (!needPosition.value) form.positionId = null
  if (!needResume.value) form.resumeId = null
  saveState()
}

async function onGenerate() {
  if (startDisabled.value) return
  generating.value = true
  questions.value = []
  saveState()
  try {
    const payload = {
      mode: form.mode,
      position_id: form.positionId,
      resume_id: form.resumeId,
      question_types: form.questionTypes,
      difficulty: form.difficulty,
      count: form.count,
      with_answer: form.withAnswer,
    }
    const resp = await generateQuestionsApi(payload)
    const data = resp.data?.data as any
    const list = Array.isArray(data?.questions) ? data.questions : Array.isArray(data) ? data : []
    questions.value = list.map(normalizeQuestion)
    // 默认切到第一个有数据的 tab
    const first = tabDefs.find((t) => grouped.value[t.key].length > 0)?.key
    if (first) activeTab.value = first
    ElMessage.success('生成完成')
    saveState()
  } catch {
    ElMessage.error('生成失败，请稍后重试')
  } finally {
    generating.value = false
  }
}

function onRegenerate() {
  onGenerate()
}

async function copyQuestion(q: Q) {
  const text = `【${difficultyText(q.difficulty)}】${q.question_content}`
  try {
    await navigator.clipboard.writeText(text)
    ElMessage.success('已复制到剪贴板')
  } catch {
    // 兜底
    const ta = document.createElement('textarea')
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
    ElMessage.success('已复制到剪贴板')
  }
}

async function onDelete(q: Q) {
  await ElMessageBox.confirm('确认删除该题目吗？', '提示', {
    type: 'warning',
    confirmButtonText: '删除',
    cancelButtonText: '取消',
  })
  try {
    // 若后端不存在/失败，则只做本地删除兜底
    if (q.id) await deleteQuestionApi(q.id)
  } catch {
    // ignore
  } finally {
    questions.value = questions.value.filter((x) => x.id !== q.id)
    ElMessage.success('已删除')
    saveState()
  }
}

const edit = reactive({
  visible: false,
  saving: false,
  scoringPointsText: '',
  model: {
    id: 0,
    question_type: 'technical',
    difficulty: 'middle',
    question_content: '',
    reference_answer: '',
  },
})

function openEdit(q: Q) {
  edit.visible = true
  edit.model = {
    id: q.id,
    question_type: q.question_type as any,
    difficulty: q.difficulty as any,
    question_content: q.question_content,
    reference_answer: q.reference_answer,
  }
  edit.scoringPointsText = (q.scoring_points_list || []).join('\n')
}

async function saveEdit() {
  edit.saving = true
  try {
    const points = parseScoringPoints(edit.scoringPointsText)
    const idx = questions.value.findIndex((x) => x.id === edit.model.id)
    if (idx >= 0) {
      const updated: Q = {
        ...questions.value[idx],
        question_type: edit.model.question_type,
        difficulty: edit.model.difficulty,
        question_content: edit.model.question_content,
        reference_answer: edit.model.reference_answer,
        scoring_points_list: points,
      }
      questions.value.splice(idx, 1, updated)
      saveState()
    }
    // 尝试同步到后端（若缺失接口或失败，不影响前端编辑）
    try {
      await updateQuestionApi(edit.model.id, {
        question_type: edit.model.question_type,
        difficulty: edit.model.difficulty,
        question_content: edit.model.question_content,
        reference_answer: edit.model.reference_answer,
        scoring_points: points,
      })
    } catch {
      // ignore
    }
    ElMessage.success('已保存')
    edit.visible = false
  } finally {
    edit.saving = false
  }
}

async function onSaveToBank() {
  if (!questions.value.length) return
  saving.value = true
  try {
    const ids = questions.value.map((q) => q.id).filter(Boolean)
    await saveQuestionsToBankApi(ids)
    ElMessage.success('已保存到题库')
  } catch {
    ElMessage.warning('保存到题库失败（后端可能未启用），已保留当前页面结果')
  } finally {
    saving.value = false
  }
}

function onExportWord() {
  // 后端暂无导出Word接口：前端兜底导出为 txt（避免程序报错）
  try {
    const lines: string[] = []
    for (const t of tabDefs) {
      const list = grouped.value[t.key]
      if (!list.length) continue
      lines.push(`### ${t.label}（${list.length}）`)
      list.forEach((q, i) => {
        lines.push(`${i + 1}. [${difficultyText(q.difficulty)}] ${q.question_content}`)
        if (q.reference_answer) lines.push(`参考答案：${q.reference_answer}`)
        if (q.scoring_points_list.length) lines.push(`评分要点：${q.scoring_points_list.join('；')}`)
        lines.push('')
      })
      lines.push('')
    }
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `面试题_${Date.now()}.txt`
    a.click()
    URL.revokeObjectURL(url)
    ElMessage.info('已导出为 txt（后端暂未提供 Word 导出接口）')
  } catch {
    ElMessage.error('导出失败')
  }
}

onMounted(async () => {
  restoreState()
  try {
    const pr = await getPositionListApi({ page: 1, page_size: 200 })
    positions.value = pr.data?.data?.list || []
  } catch {
    positions.value = []
  }
  try {
    const rr = await getResumeListApi({ page: 1, page_size: 200 })
    resumes.value = rr.data?.list || []
  } catch {
    resumes.value = []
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

.card {
  border-radius: 8px;
  margin-bottom: 12px;
}

.card-title {
  font-weight: 800;
  color: #303133;
}

.mode-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}

.mode-label {
  font-weight: 700;
  color: #303133;
}

.rec-tag {
  margin-left: 6px;
}

.select-row {
  margin-bottom: 12px;
}

.field-label {
  font-size: 12px;
  color: #606266;
  margin-bottom: 6px;
  font-weight: 700;
}

.cfg-form :deep(.el-form-item) {
  margin-right: 14px;
  margin-bottom: 10px;
}

.loading-wrap {
  min-height: 280px;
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

.empty-wrap {
  margin-top: 10px;
}

.q-list {
  display: flex;
  flex-direction: column;
  gap: 12px; /* 题目卡片之间间距12px */
}

.q-card {
  border-radius: 8px;
}

.q-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.q-left {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.q-index {
  font-weight: 800;
  color: #303133;
}

.q-actions {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  white-space: nowrap;
}

.q-content {
  margin-top: 10px;
  font-size: 15px;
  font-weight: 500;
  color: #303133;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace;
  white-space: pre-wrap;
}

.q-collapse {
  margin-top: 10px;
}

.q-text {
  color: #606266;
  line-height: 1.7;
  white-space: pre-wrap;
}

.points {
  margin: 0;
  padding-left: 18px;
  color: #606266;
  line-height: 1.7;
}

.muted {
  color: #909399;
}

.footer-bar {
  margin-top: 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.footer-right {
  display: inline-flex;
  gap: 10px;
  flex-wrap: wrap;
}
</style>

