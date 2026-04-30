<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'
import type { ECharts, EChartsOption } from 'echarts'

import { getPositionListApi, getPositionDetailApi, type PositionItem } from '../api/position'
import { getResumeListApi, type ResumeListItem } from '../api/resume'
import { getEvaluationHistoryApi } from '../api/evaluation'
import {
  analyzeComparisonApi,
  createComparisonApi,
  exportComparisonPdfApi,
  getComparisonDetailApi,
  getComparisonHistoryListApi,
  type ComparisonHistoryItem,
} from '../api/candidate_comparison'

type ChartMode = 'bar' | 'radar'

const positions = ref<PositionItem[]>([])
const positionId = ref<number | undefined>(undefined)
const positionDetail = ref<PositionItem | null>(null)

const resumeOptions = ref<ResumeListItem[]>([])
const selectedResumeIds = ref<number[]>([])

const loadingPositions = ref(false)
const loadingCandidates = ref(false)
const comparing = ref(false)

const loadingHistory = ref(false)
const historyList = ref<ComparisonHistoryItem[]>([])
const historyPage = ref(1)
const historyPageSize = ref(10)
const historyTotal = ref(0)
const historyCardRef = ref<HTMLDivElement | null>(null)

const comparisonId = ref<number | null>(null)
const comparisonDetail = ref<any>(null)

const chartMode = ref<ChartMode>('bar')
const chartRef = ref<HTMLDivElement | null>(null)
let chart: ECharts | null = null

const activeAiTab = ref<string>('')

function safeJsonParse<T = any>(value: unknown, fallback: T): T {
  if (value == null) return fallback
  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as T
    } catch {
      return fallback
    }
  }
  return value as T
}

function normalizeArrayField(value: unknown): any[] {
  if (Array.isArray(value)) return value
  const parsed = safeJsonParse<any>(value, null)
  return Array.isArray(parsed) ? parsed : []
}

function normalizeObjectField(value: unknown): Record<string, any> {
  if (value && typeof value === 'object' && !Array.isArray(value)) return value as Record<string, any>
  const parsed = safeJsonParse<any>(value, null)
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed as Record<string, any>
  return {}
}

const comparisonCandidates = computed<any[]>(() => {
  const raw = comparisonDetail.value?.comparison_data
  let arr = normalizeArrayField(raw)
  // 详情接口里 comparison_data 可能为 JSON 字符串、或误存为单对象
  if (!arr.length && raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const nested = (raw as any).candidates ?? (raw as any).list
    if (Array.isArray(nested)) arr = nested
  }
  return arr
})

const rankingList = computed<any[]>(() => {
  const raw = comparisonDetail.value?.ranking
  const arr = normalizeArrayField(raw)
  if (!arr.length) {
    // 兜底：无 ranking 时按综合得分排序生成简易排名
    const rows = comparisonCandidates.value
      .map((c) => ({
        rank: 0,
        name: String(c?.name || '未知'),
        score: Number(c?.evaluation?.total_score ?? 0),
        reason: '基于综合得分自动生成（AI 排名缺失）',
      }))
      .sort((a, b) => b.score - a.score)
    rows.forEach((r, idx) => (r.rank = idx + 1))
    return rows
  }
  return arr
    .map((r) => ({
      rank: Number(r?.rank ?? 0) || 0,
      name: String(r?.name ?? '未知'),
      score: Number(r?.score ?? 0),
      reason: String(r?.reason ?? ''),
    }))
    .sort((a, b) => a.rank - b.rank)
})

const recommendation = computed(() => normalizeObjectField(comparisonDetail.value?.recommendation))

const candidateAnalysisList = computed<any[]>(() => normalizeArrayField(comparisonDetail.value?.candidate_analysis))

const comparisonSummary = computed(() => String(comparisonDetail.value?.comparison_summary || ''))
const hiringAdvice = computed(() => String(comparisonDetail.value?.hiring_advice || ''))

const scoreDimensions = [
  { key: 'professional_score', label: '专业能力' },
  { key: 'logic_score', label: '逻辑思维' },
  { key: 'communication_score', label: '沟通表达' },
  { key: 'learning_score', label: '学习能力' },
  { key: 'teamwork_score', label: '团队协作' },
  { key: 'culture_score', label: '文化匹配' },
] as const

const palette = ['#409EFF', '#67C23A', '#E6A23C', '#F56C6C', '#909399']

function medalIcon(rank: number) {
  if (rank === 1) return '🥇'
  if (rank === 2) return '🥈'
  if (rank === 3) return '🥉'
  return ''
}

async function loadPositions() {
  loadingPositions.value = true
  try {
    const resp = await getPositionListApi({ page: 1, page_size: 200, status: 1 })
    positions.value = resp.data.data.list || []
  } catch {
    positions.value = []
  } finally {
    loadingPositions.value = false
  }
}

async function loadPositionDetail(id: number) {
  try {
    const resp = await getPositionDetailApi(id)
    positionDetail.value = resp.data.data
  } catch {
    positionDetail.value = null
  }
}

async function hasEvaluationHistory(resumeId: number) {
  try {
    const resp = await getEvaluationHistoryApi(resumeId)
    if (resp.data.code !== 0) return false
    const data: any = resp.data.data
    if (Array.isArray(data)) return data.length > 0
    if (data && typeof data === 'object') {
      if (Array.isArray(data.list)) return data.list.length > 0
      if (Array.isArray(data.items)) return data.items.length > 0
    }
    return Boolean(data)
  } catch {
    return false
  }
}

async function loadEvaluatedCandidatesForPosition(pid: number) {
  loadingCandidates.value = true
  selectedResumeIds.value = []
  resumeOptions.value = []
  try {
    const listResp = await getResumeListApi({ position_id: pid, page: 1, page_size: 500 })
    const data = listResp.data
    const all = data.list || []
    // 并发限制，避免一次性打爆后端
    const concurrency = 6
    const evaluated: ResumeListItem[] = []
    for (let i = 0; i < all.length; i += concurrency) {
      const chunk = all.slice(i, i + concurrency)
      const flags = await Promise.all(
        chunk.map(async (r) => ({ r, ok: await hasEvaluationHistory(r.id) })),
      )
      flags.forEach((x) => {
        if (x.ok) evaluated.push(x.r)
      })
    }
    resumeOptions.value = evaluated
    if (!evaluated.length) {
      ElMessage.warning('该岗位下暂无“有评价记录”的候选人（或评价历史接口不可用）')
    }
  } catch {
    resumeOptions.value = []
    ElMessage.error('加载候选人列表失败')
  } finally {
    loadingCandidates.value = false
  }
}

watch(positionId, async (id) => {
  if (!id) {
    resumeOptions.value = []
    selectedResumeIds.value = []
    positionDetail.value = null
    historyList.value = []
    historyTotal.value = 0
    return
  }
  historyPage.value = 1
  await Promise.all([loadPositionDetail(id), loadEvaluatedCandidatesForPosition(id), loadHistory()])
})

const comparisonData = computed(() => (comparisonDetail.value ? true : false))

async function loadHistory() {
  if (!positionId.value) {
    historyList.value = []
    historyTotal.value = 0
    return
  }
  loadingHistory.value = true
  try {
    const resp = await getComparisonHistoryListApi({
      position_id: positionId.value,
      page: historyPage.value,
      page_size: historyPageSize.value,
    })
    const data = resp.data.data
    historyList.value = data?.list || []
    historyTotal.value = data?.page_info?.total || 0
  } catch {
    historyList.value = []
    historyTotal.value = 0
  } finally {
    loadingHistory.value = false
  }
}

async function openHistoryDetail(row: ComparisonHistoryItem) {
  comparisonId.value = row.id
  comparing.value = true
  try {
    const detailResp = await getComparisonDetailApi(row.id)
    comparisonDetail.value = detailResp.data.data

    const pid = Number(detailResp.data.data?.position_id ?? positionId.value)
    if (pid) {
      positionId.value = pid
      await loadPositionDetail(pid)
    }

    const aiList = normalizeArrayField(detailResp.data.data?.candidate_analysis)
    activeAiTab.value = aiList.length ? String(aiList[0]?.name || '__empty__') : '__empty__'
  } catch {
    // 全局错误提示
  } finally {
    comparing.value = false
    await nextTick()
    renderChart()
  }
}

async function backToHistoryList() {
  comparisonDetail.value = null
  comparisonId.value = null
  await nextTick()
  // 轻量回到列表位置，避免“看完详情找不到列表”体验
  historyCardRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

const tableRows = computed(() => {
  const cols = comparisonCandidates.value
  return [
    { key: 'name', label: '姓名', type: 'text', getter: (c: any) => String(c?.name || '-') },
    {
      key: 'edu_school',
      label: '学历/院校',
      type: 'text',
      getter: (c: any) => {
        const edu = c?.education || '-'
        const school = c?.school || '-'
        return `${edu} / ${school}`
      },
    },
    {
      key: 'work_years',
      label: '工作年限',
      type: 'number',
      getter: (c: any) => {
        const y = c?.work_years
        if (y === null || y === undefined || y === '') return '-'
        return `${Number(y)}年`
      },
      rawGetter: (c: any) => {
        const y = c?.work_years
        const n = Number(y)
        return Number.isFinite(n) ? n : NaN
      },
    },
    { key: 'current_company', label: '当前公司', type: 'text', getter: (c: any) => String(c?.current_company || '-') },
    { key: 'current_position', label: '当前职位', type: 'text', getter: (c: any) => String(c?.current_position || '-') },
    {
      key: 'skills',
      label: '技能标签（前5）',
      type: 'count',
      getter: (c: any) => {
        const skills = Array.isArray(c?.skills) ? c.skills : []
        return skills.slice(0, 5).join('、') || '-'
      },
      countGetter: (c: any) => (Array.isArray(c?.skills) ? c.skills.length : 0),
    },
    {
      key: 'total_score',
      label: '综合评分',
      type: 'number',
      getter: (c: any) => (c?.evaluation ? `${Number(c.evaluation.total_score || 0)}分` : '-'),
      rawGetter: (c: any) => Number(c?.evaluation?.total_score ?? NaN),
    },
    {
      key: 'professional_score',
      label: '专业能力',
      type: 'number',
      getter: (c: any) => (c?.evaluation ? `${Number(c.evaluation.professional_score || 0)}分` : '-'),
      rawGetter: (c: any) => Number(c?.evaluation?.professional_score ?? NaN),
    },
    {
      key: 'match_rate',
      label: '匹配度（估算）',
      type: 'number',
      getter: (c: any) => {
        const ev = c?.evaluation
        if (!ev) return '-'
        const vals = [
          ev.professional_score,
          ev.logic_score,
          ev.communication_score,
          ev.learning_score,
          ev.teamwork_score,
          ev.culture_score,
        ].map((x: any) => Number(x))
        if (vals.some((n) => Number.isNaN(n))) return '-'
        const avg = vals.reduce((a, b) => a + b, 0) / vals.length
        return `${avg.toFixed(0)}%`
      },
      rawGetter: (c: any) => {
        const ev = c?.evaluation
        if (!ev) return NaN
        const vals = [
          ev.professional_score,
          ev.logic_score,
          ev.communication_score,
          ev.learning_score,
          ev.teamwork_score,
          ev.culture_score,
        ].map((x: any) => Number(x))
        if (vals.some((n) => Number.isNaN(n))) return NaN
        return vals.reduce((a, b) => a + b, 0) / vals.length
      },
    },
    {
      key: 'rec_level',
      label: '推荐等级（估算）',
      type: 'text',
      getter: (c: any) => {
        const t = Number(c?.evaluation?.total_score)
        if (Number.isNaN(t)) return '-'
        if (t >= 90) return '强烈推荐'
        if (t >= 80) return '推荐'
        return '一般'
      },
    },
  ].map((row) => {
    const values = cols.map((c) => row.getter(c))
    const bestIdxs = computeBestIndexes(row, cols)
    return { ...row, values, bestIdxs }
  })
})

function computeBestIndexes(row: any, cols: any[]): number[] {
  if (!cols.length) return []
  if (row.type === 'number') {
    const nums = cols.map((c) => Number(row.rawGetter ? row.rawGetter(c) : NaN))
    const valid = nums.map((n, i) => ({ n, i })).filter((x) => !Number.isNaN(x.n))
    if (!valid.length) return []
    const max = Math.max(...valid.map((x) => x.n))
    return valid.filter((x) => x.n === max).map((x) => x.i)
  }
  if (row.type === 'count') {
    const nums = cols.map((c) => Number(row.countGetter(c)))
    const valid = nums.map((n, i) => ({ n, i })).filter((x) => !Number.isNaN(x.n))
    if (!valid.length) return []
    const max = Math.max(...valid.map((x) => x.n))
    return valid.filter((x) => x.n === max).map((x) => x.i)
  }
  if (row.key === 'edu_school') {
    const order = ['博士', '硕士', '研究生', '本科', '大专', '专科', '高中']
    const scores = cols.map((c) => {
      const edu = String(c?.education || '')
      const idx = order.findIndex((k) => edu.includes(k))
      return idx === -1 ? -1 : order.length - idx
    })
    const max = Math.max(...scores)
    if (max <= 0) return []
    return scores.map((s, i) => ({ s, i })).filter((x) => x.s === max).map((x) => x.i)
  }
  return []
}

function jobRequirementText(rowKey: string) {
  const req = positionDetail.value?.requirements || ''
  if (!req) return '-'
  // 极简兜底：从岗位要求文本里抓关键词（没有也不报错）
  if (rowKey === 'edu_school') {
    const hit = ['博士', '硕士', '本科', '大专'].find((k) => req.includes(k))
    return hit ? `${hit}及以上学历` : '详见岗位要求'
  }
  if (rowKey === 'work_years') {
    const m = req.match(/(\d+)\s*年/)
    return m ? `${m[1]}年及以上` : '详见岗位要求'
  }
  if (rowKey === 'total_score') return '越高越好'
  if (rowKey === 'professional_score') return '越高越好'
  if (rowKey === 'match_rate') return '越高越好'
  if (rowKey === 'rec_level') return '推荐及以上'
  return '—'
}

function headerCellStyle() {
  return { textAlign: 'center' }
}

// 对比项列 + 岗位要求列 + 候选人列：前两列不高亮，候选人列从 index=2 开始
function tableCellStyle({ row, columnIndex }: any) {
  const style: any = { textAlign: 'center' }
  const candIndex = columnIndex - 2
  if (candIndex >= 0 && row?.bestIdxs?.includes(candIndex)) {
    style.background = '#f0f9eb'
  }
  return style
}

function disposeChart() {
  if (chart) {
    chart.dispose()
    chart = null
  }
}

function buildBarOption(names: string[], series: EChartsOption['series']): EChartsOption {
  return {
    tooltip: { trigger: 'axis' },
    legend: { top: 0 },
    grid: { left: 40, right: 20, top: 40, bottom: 40 },
    xAxis: { type: 'category', data: names, axisLabel: { interval: 0 } },
    yAxis: { type: 'value', min: 0, max: 100 },
    series,
  }
}

function buildRadarOption(indicators: { name: string; max: number }[], series: EChartsOption['series']): EChartsOption {
  const names = (series as any[]).map((s) => s.name).filter(Boolean)
  return {
    tooltip: {},
    legend: { type: 'scroll', top: 0, data: names },
    radar: {
      indicator: indicators,
      center: ['50%', '55%'],
      radius: '65%',
    },
    series: [
      {
        type: 'radar',
        data: series as any,
      },
    ],
  }
}

function renderChart() {
  // 每次重新挂载/切换详情时容器尺寸可能为 0，复用实例易导致宽高异常，故先销毁再初始化
  disposeChart()
  const el = chartRef.value
  if (!el) return
  const candidates = comparisonCandidates.value
  if (!candidates.length) return

  const names = candidates.map((c) => String(c?.name || '未知'))

  let opt: EChartsOption
  if (chartMode.value === 'bar') {
    // X轴：候选人姓名；系列：关键分数（默认展示综合得分+专业能力）；颜色：按候选人区分
    const series: any[] = [
      {
        name: '综合得分',
        type: 'bar',
        data: candidates.map((c, i) => ({
          value: Number(c?.evaluation?.total_score ?? 0),
          itemStyle: { color: palette[i % palette.length] },
        })),
      },
      {
        name: '专业能力',
        type: 'bar',
        data: candidates.map((c, i) => ({
          value: Number(c?.evaluation?.professional_score ?? 0),
          itemStyle: { color: palette[i % palette.length] },
        })),
      },
    ]
    opt = buildBarOption(names, series)
  } else {
    const indicators = scoreDimensions.map((d) => ({ name: d.label, max: 100 }))
    const radarSeriesData = candidates.map((c, ci) => ({
      value: scoreDimensions.map((d) => Number(c?.evaluation?.[d.key] ?? 0)),
      name: String(c?.name || `候选人${ci + 1}`),
      lineStyle: { width: 2 },
      areaStyle: { opacity: 0.06 },
      itemStyle: { color: palette[ci % palette.length] },
    }))
    opt = buildRadarOption(indicators, radarSeriesData)
  }

  chart = echarts.init(el)
  chart.setOption(opt, true)
  requestAnimationFrame(() => {
    chart?.resize()
    requestAnimationFrame(() => chart?.resize())
  })
}

watch([comparisonDetail, chartMode], async () => {
  await nextTick()
  renderChart()
})

watch(chartRef, async () => {
  await nextTick()
  renderChart()
})

watch(comparisonId, async () => {
  await nextTick()
  renderChart()
})

function onResize() {
  chart?.resize()
}

async function startCompare() {
  if (!positionId.value) {
    ElMessage.warning('请选择岗位')
    return
  }
  if (selectedResumeIds.value.length < 2) {
    ElMessage.warning('请至少选择 2 位候选人')
    return
  }
  comparing.value = true
  comparisonDetail.value = null
  comparisonId.value = null
  try {
    const createResp = await createComparisonApi({
      position_id: positionId.value,
      resume_ids: selectedResumeIds.value,
    })
    const created = createResp.data.data
    comparisonId.value = created.id

    // AI 分析可能较慢：失败也不阻断基础对比展示
    try {
      await analyzeComparisonApi(created.id)
    } catch {
      ElMessage.warning('AI 分析生成失败：将仅展示结构化对比数据')
    }

    const detailResp = await getComparisonDetailApi(created.id)
    comparisonDetail.value = detailResp.data.data

    const aiList = normalizeArrayField(detailResp.data.data?.candidate_analysis)
    activeAiTab.value = aiList.length ? String(aiList[0]?.name || '__empty__') : '__empty__'
  } catch {
    // request 已全局提示
  } finally {
    comparing.value = false
    await nextTick()
    renderChart()
  }
}

function getFileNameFromContentDisposition(cd: string | undefined) {
  if (!cd) return ''
  const m1 = cd.match(/filename\*\s*=\s*UTF-8''([^;]+)/i)
  if (m1?.[1]) return decodeURIComponent(m1[1])
  const m2 = cd.match(/filename\s*=\s*\"?([^\";]+)\"?/i)
  return m2?.[1] ? String(m2[1]) : ''
}

async function exportPdfById(id: number) {
  try {
    const resp: any = await exportComparisonPdfApi(id)
    const blob: Blob = resp.data instanceof Blob ? resp.data : new Blob([resp.data])
    const contentType = String(resp?.headers?.['content-type'] || blob.type || '')
    const cd = String(resp?.headers?.['content-disposition'] || '')
    let fileName = getFileNameFromContentDisposition(cd) || `候选人对比_${id}.pdf`

    // 后端已改为 FileResponse 直接返回 PDF 流
    if (contentType.includes('application/pdf')) {
      const pdfBlob = blob.type === 'application/pdf' ? blob : new Blob([blob], { type: 'application/pdf' })
      const url = URL.createObjectURL(pdfBlob)
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      a.click()
      URL.revokeObjectURL(url)
      ElMessage.success('PDF 导出成功')
      return
    }

    // 业务错误时可能仍为 JSON（axios responseType=blob）
    if (contentType.includes('application/json')) {
      const text = await blob.text()
      const obj = safeJsonParse<any>(text, null)
      ElMessage.error(obj?.message || text || '导出失败')
      return
    }

    // 未带标准 Content-Type 时，尝试按 PDF 下载（兼容部分代理）
    if (blob.size > 0) {
      const url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }))
      const a = document.createElement('a')
      a.href = url
      if (!fileName.toLowerCase().endsWith('.pdf')) fileName += '.pdf'
      a.download = fileName
      a.click()
      URL.revokeObjectURL(url)
      ElMessage.success('PDF 已下载')
      return
    }

    ElMessage.error('PDF 导出失败：未收到有效文件')
  } catch {
    // 全局错误提示
  }
}

async function exportPdf() {
  if (!comparisonId.value) {
    ElMessage.warning('请先完成对比')
    return
  }
  await exportPdfById(comparisonId.value)
}

function saveResult() {
  // 后端创建对比即落库；这里做用户可感知的确认即可
  if (!comparisonId.value) {
    ElMessage.warning('暂无可保存的对比结果')
    return
  }
  ElMessage.success('对比结果已保存（创建对比时已写入数据库）')
}

watch(candidateAnalysisList, (list) => {
  if (!list.length) {
    activeAiTab.value = '__empty__'
    return
  }
  const exists = list.some((x) => String(x?.name) === activeAiTab.value)
  if (!exists) activeAiTab.value = String(list[0]?.name || activeAiTab.value)
})

onMounted(async () => {
  await loadPositions()
  if (!positionId.value && positions.value.length) {
    positionId.value = positions.value[0].id
  } else if (positionId.value) {
    await loadHistory()
  }
  window.addEventListener('resize', onResize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  disposeChart()
})
</script>

<template>
  <div class="page">
    <!-- 列表模式：开始对比 + 历史记录（查看详情后隐藏） -->
    <template v-if="!comparisonData">
      <el-card shadow="never" class="mb16">
        <div class="toolbar">
          <div class="field">
            <div class="label">对比岗位</div>
            <el-select
              v-model="positionId"
              class="w360"
              filterable
              clearable
              placeholder="请选择要对比的岗位"
              :loading="loadingPositions"
            >
              <el-option v-for="p in positions" :key="p.id" :label="p.position_name" :value="p.id" />
            </el-select>
          </div>

          <div class="field grow">
            <div class="label">选择候选人</div>
            <el-select
              v-model="selectedResumeIds"
              class="wFull"
              multiple
              filterable
              clearable
              :multiple-limit="5"
              placeholder="请选择候选人（2-5人）"
              :loading="loadingCandidates"
            >
              <el-option
                v-for="r in resumeOptions"
                :key="r.id"
                :label="r.candidate_name"
                :value="r.id"
              />
            </el-select>
          </div>

          <div class="actions">
            <el-button type="primary" :disabled="selectedResumeIds.length < 2" :loading="comparing" @click="startCompare">
              开始对比
            </el-button>
          </div>
        </div>
        <div class="hint">说明：候选人列表会过滤为“存在评价历史记录”的简历，以贴近后端对比数据来源。</div>
      </el-card>

      <el-card v-if="positionId" ref="historyCardRef" shadow="never" class="mb16">
        <template #header>
          <div class="cardTitleRow">
            <div class="cardTitle">已生成的候选人对比记录</div>
            <div class="rightOps">
              <el-button size="small" :loading="loadingHistory" @click="loadHistory">刷新</el-button>
            </div>
          </div>
        </template>

        <el-table :data="historyList" border stripe style="width: 100%" v-loading="loadingHistory">
          <el-table-column prop="id" label="ID" width="90" align="center" />
          <el-table-column prop="created_at" label="生成时间" min-width="180" align="center" />
          <el-table-column label="对比人数" width="100" align="center">
            <template #default="{ row }">
              {{ Array.isArray(row.resume_ids) ? row.resume_ids.length : 0 }}
            </template>
          </el-table-column>
          <el-table-column prop="comparison_summary" label="摘要" min-width="260" show-overflow-tooltip />
          <el-table-column label="操作" width="220" align="center" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="openHistoryDetail(row)">查看详情</el-button>
              <el-button link type="primary" @click="exportPdfById(row.id)">导出PDF</el-button>
            </template>
          </el-table-column>
        </el-table>

        <div class="pager">
          <el-pagination
            v-model:current-page="historyPage"
            v-model:page-size="historyPageSize"
            :page-sizes="[10, 20, 50]"
            layout="total, sizes, prev, pager, next, jumper"
            :total="historyTotal"
            @change="loadHistory"
          />
        </div>
      </el-card>
    </template>

    <!-- 详情全屏：仅展示对比结果，返回列表后恢复上方面板 -->
    <div v-else class="detailFullPage">
      <div class="detailTopBar mb16">
        <el-button @click="backToHistoryList">返回列表</el-button>
        <div class="detailMeta">当前对比ID：{{ comparisonId ?? '-' }}</div>
      </div>
      <el-card shadow="never" class="mb16">
        <template #header>
          <div class="cardTitle">基础信息对比</div>
        </template>

        <el-table
          :data="tableRows"
          border
          stripe
          style="width: 100%"
          :header-cell-style="headerCellStyle"
          :cell-style="tableCellStyle"
        >
          <el-table-column prop="label" label="对比项" width="180" fixed="left" align="center" />

          <el-table-column label="岗位要求" width="200" align="center">
            <template #default="{ row }">
              <span class="nowrap">{{ jobRequirementText(row.key) }}</span>
            </template>
          </el-table-column>

          <el-table-column
            v-for="(c, idx) in comparisonCandidates"
            :key="String(c?.resume_id ?? idx)"
            :label="String(c?.name || `候选人${idx + 1}`)"
            min-width="200"
            align="center"
          >
            <template #default="{ row }">
              <el-tooltip :content="String(row.values[idx])" placement="top" :disabled="String(row.values[idx]).length < 18">
                <span class="ellipsis">{{ row.values[idx] }}</span>
              </el-tooltip>
            </template>
          </el-table-column>
        </el-table>
      </el-card>

      <el-card shadow="never" class="mb16">
        <template #header>
          <div class="cardTitleRow">
            <div class="cardTitle">评分对比</div>
            <el-radio-group v-model="chartMode" size="small">
              <el-radio-button label="bar">柱状图</el-radio-button>
              <el-radio-button label="radar">雷达图</el-radio-button>
            </el-radio-group>
          </div>
        </template>
        <div :key="'chart-' + String(comparisonId ?? '')" ref="chartRef" class="chart"></div>
      </el-card>

      <el-card shadow="never" class="mb16 rankCard">
        <template #header>
          <div class="cardTitle">综合得分排名</div>
        </template>
        <el-empty v-if="!rankingList.length" description="暂无排名数据" />
        <div v-else class="rankList">
          <div v-for="item in rankingList" :key="`${item.rank}-${item.name}`" class="rankItem">
            <div class="rankLeft">
              <span class="medal">{{ medalIcon(item.rank) }}</span>
              <span class="rankNo">第{{ item.rank }}名</span>
              <span class="name">{{ item.name }}</span>
            </div>
            <div class="rankMid">
              <span class="score">{{ item.score }}分</span>
            </div>
            <div class="rankRight">
              <span class="reason">{{ item.reason || '—' }}</span>
            </div>
          </div>
        </div>
      </el-card>

      <el-card shadow="never" class="mb16">
        <template #header>
          <div class="cardTitle">AI 对比分析</div>
        </template>

        <el-alert type="success" :closable="false" class="mb12" title="AI 推荐结论">
          <div class="recBlock">
            <div><span class="k">最佳人选：</span>{{ recommendation.best_choice || '—' }}</div>
            <div><span class="k">推荐理由：</span>{{ recommendation.reason || '—' }}</div>
            <div class="mt8"><span class="k">备选人选：</span>{{ recommendation.alternative || '—' }}</div>
            <div><span class="k">备选理由：</span>{{ recommendation.alternative_reason || '—' }}</div>
            <div class="mt8"><span class="k">对比总结：</span>{{ comparisonSummary || '—' }}</div>
            <div class="mt8"><span class="k">最终录用建议：</span>{{ hiringAdvice || '—' }}</div>
          </div>
        </el-alert>

        <el-tabs v-model="activeAiTab" type="border-card">
          <el-tab-pane v-for="c in candidateAnalysisList" :key="String(c.name)" :label="String(c.name || '未知')" :name="String(c.name || '未知')">
            <div class="aiGrid">
              <div>
                <div class="subTitle">相比其他候选人的优势</div>
                <ul class="list ok">
                  <li v-for="(t, i) in normalizeArrayField(c.advantages_over_others)" :key="i">{{ String(t) }}</li>
                  <li v-if="!normalizeArrayField(c.advantages_over_others).length">暂无</li>
                </ul>
              </div>
              <div>
                <div class="subTitle">相比其他候选人的劣势</div>
                <ul class="list warn">
                  <li v-for="(t, i) in normalizeArrayField(c.disadvantages)" :key="i">{{ String(t) }}</li>
                  <li v-if="!normalizeArrayField(c.disadvantages).length">暂无</li>
                </ul>
              </div>
              <div class="full">
                <div class="subTitle">适合场景说明</div>
                <div class="para">{{ String(c.suitable_scenarios || '—') }}</div>
              </div>
              <div class="full">
                <div class="subTitle">录用风险点</div>
                <div class="para">{{ String(c.risk_points || '—') }}</div>
              </div>
            </div>
          </el-tab-pane>

          <el-tab-pane v-if="!candidateAnalysisList.length" label="无AI明细" name="__empty__">
            <el-empty description="AI 分析字段为空（可能生成失败或未写入）" />
          </el-tab-pane>
        </el-tabs>
      </el-card>

      <div class="footerBar">
        <el-button @click="exportPdf">导出对比报告（PDF）</el-button>
        <el-button type="primary" plain @click="saveResult">保存对比结果</el-button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.page {
  padding: 16px;
}
.detailFullPage {
  min-height: calc(100vh - 48px);
}
.mb16 {
  margin-bottom: 16px;
}
.mb12 {
  margin-bottom: 12px;
}
.mt8 {
  margin-top: 8px;
}
.toolbar {
  display: flex;
  gap: 12px;
  align-items: flex-end;
  flex-wrap: wrap;
}
.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.field.grow {
  flex: 1;
  min-width: 320px;
}
.label {
  font-size: 13px;
  color: #606266;
}
.actions {
  display: flex;
  align-items: center;
}
.w360 {
  width: 360px;
}
.wFull {
  width: 100%;
}
.hint {
  margin-top: 10px;
  color: #909399;
  font-size: 12px;
}
.cardTitle {
  font-weight: 600;
}
.cardTitleRow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.rightOps {
  display: flex;
  align-items: center;
  gap: 8px;
}
.pager {
  margin-top: 12px;
  display: flex;
  justify-content: flex-end;
}
.detailTopBar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.detailMeta {
  color: #909399;
  font-size: 12px;
}
.chart {
  width: 100%;
  height: 400px;
}
.rankCard {
  border: 1px solid #ebeef5;
}
.rankList {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.rankItem {
  display: grid;
  grid-template-columns: 320px 120px 1fr;
  gap: 10px;
  padding: 12px 12px;
  border: 1px solid #ebeef5;
  border-radius: 10px;
  background: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
  align-items: center;
}
.rankLeft {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.medal {
  width: 28px;
  display: inline-flex;
  justify-content: center;
}
.rankNo {
  color: #606266;
  white-space: nowrap;
}
.name {
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.score {
  color: #409eff;
  font-weight: 700;
  white-space: nowrap;
}
.reason {
  color: #606266;
  line-height: 1.6;
}
.footerBar {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  padding: 8px 0 24px;
}
.recBlock {
  line-height: 1.7;
  color: #303133;
}
.k {
  color: #67c23a;
  font-weight: 600;
}
.aiGrid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.aiGrid .full {
  grid-column: 1 / -1;
}
.subTitle {
  font-weight: 600;
  margin-bottom: 8px;
}
.list {
  margin: 0;
  padding-left: 18px;
}
.list.ok li {
  color: #67c23a;
}
.list.warn li {
  color: #e6a23c;
}
.para {
  color: #606266;
  line-height: 1.7;
  white-space: pre-wrap;
}
.nowrap {
  white-space: nowrap;
}
.ellipsis {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
}
</style>
