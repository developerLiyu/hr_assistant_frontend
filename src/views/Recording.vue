<template>
  <div class="page">
    <h2 class="title">面试录音管理</h2>

    <!-- 顶部操作区 -->
    <div class="toolbar">
      <el-button type="primary" :icon="Upload" @click="openUpload">上传录音</el-button>
      <div class="filters">
        <el-select
          v-model="filters.resumeId"
          filterable
          clearable
          placeholder="全部候选人"
          class="filter"
          @change="onSearch"
        >
          <el-option v-for="r in resumes" :key="r.id" :label="r.candidate_name" :value="r.id" />
        </el-select>
        <el-select v-model="filters.status" clearable placeholder="全部状态" class="filter" @change="onSearch">
          <el-option label="全部" value="" />
          <el-option label="未转写" value="0" />
          <el-option label="转写中" value="1" />
          <el-option label="已完成" value="2" />
          <el-option label="失败" value="3" />
        </el-select>
      </div>
    </div>

    <!-- 列表 -->
    <el-table v-loading="loading" :data="tableData" stripe border class="table" table-layout="fixed">
      <el-table-column prop="file_name" label="文件名" min-width="220" show-overflow-tooltip />
      <el-table-column label="关联候选人" width="120" show-overflow-tooltip>
        <template #default="{ row }">
          <el-button link type="primary" class="link" @click="goResume(row.resume_id)">
            {{ resumeName(row.resume_id) }}
          </el-button>
        </template>
      </el-table-column>
      <el-table-column label="关联岗位" width="140" show-overflow-tooltip>
        <template #default="{ row }">{{ positionName(row.position_id) }}</template>
      </el-table-column>
      <el-table-column label="时长" width="110" align="center">
        <template #default="{ row }">{{ formatDuration(row.duration) }}</template>
      </el-table-column>
      <el-table-column label="大小" width="110" align="center">
        <template #default="{ row }">{{ formatSize(row.file_size) }}</template>
      </el-table-column>
      <el-table-column label="转写状态" width="110" align="center">
        <template #default="{ row }">
          <el-tag :type="statusTagType(row.transcript_status)" class="status-tag">
            <template v-if="row.transcript_status === 1">
              <el-icon class="spin"><Loading /></el-icon>
            </template>
            {{ statusText(row.transcript_status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="created_at" label="上传时间" width="140" align="center">
        <template #default="{ row }">{{ formatDate(row.created_at) }}</template>
      </el-table-column>

      <el-table-column fixed="right" label="操作" width="340">
        <template #default="{ row }">
          <div class="ops">
            <el-button link :icon="VideoPlay" @click="openPlayer(row)">播放</el-button>
            <el-button v-if="row.transcript_status === 0" link :icon="Document" @click="onTranscribe(row)">
              转写
            </el-button>
            <el-button v-if="row.transcript_status === 2" link @click="openTranscript(row)">查看文字稿</el-button>
            <el-button
              v-if="row.transcript_status === 2"
              link
              :loading="summaryLoadingIds.has(row.id)"
              @click="generateSummary(row)"
            >
              生成摘要
            </el-button>
            <el-button v-if="row.transcript_status === 2" link @click="goSummary(row)">面试摘要</el-button>
            <el-button link type="danger" :icon="Delete" @click="onDelete(row)">删除</el-button>
          </div>
        </template>
      </el-table-column>
    </el-table>

    <!-- 分页 -->
    <div class="pagination">
      <el-pagination
        layout="total, sizes, prev, pager, next, jumper"
        :page-sizes="[10, 20, 50]"
        :total="total"
        v-model:current-page="page"
        v-model:page-size="pageSize"
        @current-change="loadData"
        @size-change="onSizeChange"
      />
    </div>

    <!-- 上传对话框 -->
    <el-dialog v-model="upload.visible" title="上传面试录音" width="500px">
      <el-upload
        class="uploader"
        drag
        :auto-upload="false"
        :limit="1"
        accept=".mp3,.wav,.m4a,.aac"
        :on-change="onPickFile"
        :on-remove="onRemoveFile"
      >
        <el-icon class="upload-icon" :size="36"><UploadFilled /></el-icon>
        <div class="el-upload__text">将文件拖到此处，或点击选择</div>
        <template #tip>
          <div class="tip">支持格式：MP3、WAV、M4A</div>
        </template>
      </el-upload>

      <div class="dlg-form">
        <div class="field-label">关联候选人（必选）</div>
        <el-select v-model="upload.resumeId" filterable placeholder="请选择候选人" style="width: 100%">
          <el-option v-for="r in resumes" :key="r.id" :label="r.candidate_name" :value="r.id" />
        </el-select>

        <div class="field-label">关联岗位（可选）</div>
        <el-select v-model="upload.positionId" clearable filterable placeholder="请选择岗位" style="width: 100%">
          <el-option v-for="p in positions" :key="p.id" :label="p.position_name" :value="p.id" />
        </el-select>

        <div class="field-label">面试日期</div>
        <el-date-picker v-model="upload.interviewDate" type="date" placeholder="选择日期" style="width: 100%" />

        <div class="field-label">面试官</div>
        <el-input v-model="upload.interviewer" placeholder="输入面试官姓名" />
      </div>

      <template #footer>
        <el-button @click="upload.visible = false">取消</el-button>
        <el-button type="primary" :loading="uploading" @click="doUpload">上传</el-button>
      </template>
    </el-dialog>

    <!-- 播放对话框 -->
    <el-dialog v-model="player.visible" title="播放录音" width="720px" @closed="stopAudio">
      <div class="player-info">
        <div class="pi-line"><span class="k">文件名：</span>{{ player.info.file_name || '-' }}</div>
        <div class="pi-line"><span class="k">候选人：</span>{{ resumeName(player.info.resume_id) }}</div>
        <div class="pi-line"><span class="k">时长：</span>{{ formatDuration(player.info.duration) }}</div>
      </div>

      <div class="audio-box">
        <audio ref="audioRef" :src="player.audioUrl" preload="metadata" @loadedmetadata="onMeta" @timeupdate="onTick" @ended="onEnded" />

        <div class="controls">
          <el-button :icon="playing ? VideoPause : VideoPlay" @click="togglePlay">
            {{ playing ? '暂停' : '播放' }}
          </el-button>

          <div class="prog">
            <el-slider v-model="cur" :min="0" :max="dur" :step="0.1" @change="onSeek" />
            <div class="time">{{ formatClock(cur) }} / {{ formatClock(dur) }}</div>
          </div>

          <div class="vol">
            <span class="vol-label">音量</span>
            <el-slider v-model="vol" :min="0" :max="100" :step="1" @input="onVol" />
          </div>
        </div>

        <div v-if="player.audioError" class="warn">
          无法播放该录音。若后端未提供文件访问地址，请配置静态文件服务或增加下载/流式接口。
        </div>
      </div>

      <template #footer>
        <el-button @click="player.visible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 文字稿对话框 -->
    <el-dialog v-model="trans.visible" width="70%" title="文字稿查看">
      <div class="trans-info">
        <div class="ti-item"><span class="k">候选人：</span>{{ resumeName(trans.info.resume_id) }}</div>
        <div class="ti-item"><span class="k">岗位：</span>{{ positionName(trans.info.position_id) }}</div>
        <div class="ti-item"><span class="k">面试日期：</span>{{ trans.info.interview_date || '-' }}</div>
        <div class="ti-item"><span class="k">时长：</span>{{ formatDuration(trans.info.duration) }}</div>
      </div>

      <div class="trans-body">
        <div v-if="!trans.editing" class="trans-read">{{ trans.text || '暂无文字稿' }}</div>
        <el-input v-else v-model="trans.text" type="textarea" :rows="20" />
      </div>

      <template #footer>
        <el-button @click="toggleEdit">{{ trans.editing ? '取消编辑' : '编辑' }}</el-button>
        <el-button v-if="trans.editing" type="primary" :loading="trans.saving" @click="saveTranscript">保存</el-button>
        <el-button :loading="summaryLoading" @click="generateSummary(trans.info)">生成摘要</el-button>
        <el-button @click="trans.visible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Delete,
  Document,
  Loading,
  Upload,
  UploadFilled,
  VideoPause,
  VideoPlay,
} from '@element-plus/icons-vue'

import { getPositionListApi, type PositionItem } from '../api/position'
import { getResumeListApi, type ResumeListItem } from '../api/resume'
import {
  deleteRecordingApi,
  getRecordingDetailApi,
  getRecordingListApi,
  getTranscriptApi,
  startTranscribeApi,
  updateTranscriptApi,
  uploadRecordingApi,
  type RecordingDetail,
  type RecordingListItem,
} from '../api/recording'
import { generateSummaryApi } from '../api/summary'

const router = useRouter()

const loading = ref(false)
const tableData = ref<RecordingListItem[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)

const resumes = ref<ResumeListItem[]>([])
const positions = ref<PositionItem[]>([])

const filters = reactive({
  resumeId: undefined as number | undefined,
  status: '' as string,
})

// 转写中自动刷新：避免一直停留在“转写中”
const pollTimer = ref<number | null>(null)

const resumeMap = computed(() => {
  const m = new Map<number, string>()
  for (const r of resumes.value) m.set(r.id, r.candidate_name)
  return m
})
const positionMap = computed(() => {
  const m = new Map<number, string>()
  for (const p of positions.value) m.set(p.id, p.position_name)
  return m
})

function resumeName(id: number) {
  return resumeMap.value.get(id) || `ID:${id}`
}
function positionName(id?: number | null) {
  if (!id) return '—'
  return positionMap.value.get(id) || `ID:${id}`
}

function formatDate(v?: string) {
  if (!v) return '-'
  return String(v).slice(0, 16).replace('T', ' ')
}

function formatDuration(sec?: number | null) {
  if (sec == null) return '—'
  const s = Math.max(0, Math.floor(sec))
  const h = String(Math.floor(s / 3600)).padStart(2, '0')
  const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0')
  const ss = String(s % 60).padStart(2, '0')
  return `${h}:${m}:${ss}`
}

function formatSize(bytes?: number | null) {
  if (bytes == null || bytes <= 0) return '—'
  const mb = bytes / 1024 / 1024
  if (mb < 1024) return `${mb.toFixed(1)} MB`
  return `${(mb / 1024).toFixed(1)} GB`
}

function statusText(s: number) {
  return s === 0 ? '未转写' : s === 1 ? '转写中' : s === 2 ? '已完成' : s === 3 ? '失败' : '未知'
}
function statusTagType(s: number) {
  return s === 0 ? 'info' : s === 1 ? 'primary' : s === 2 ? 'success' : s === 3 ? 'danger' : 'info'
}

async function loadData() {
  loading.value = true
  try {
    const resp = await getRecordingListApi({
      resume_id: filters.resumeId != null ? String(filters.resumeId) : undefined,
      transcript_status: filters.status || undefined,
      page: page.value,
      page_size: pageSize.value,
    })
    tableData.value = resp.data?.list || []
    total.value = resp.data?.pagination?.total || 0
  } catch {
    tableData.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

function ensurePolling() {
  const hasTranscribing = tableData.value.some((x) => x.transcript_status === 1)
  if (!hasTranscribing) {
    if (pollTimer.value != null) {
      window.clearInterval(pollTimer.value)
      pollTimer.value = null
    }
    return
  }
  if (pollTimer.value != null) return
  pollTimer.value = window.setInterval(async () => {
    // 有“转写中”时才刷新，避免频繁请求
    if (loading.value) return
    if (!tableData.value.some((x) => x.transcript_status === 1)) return
    await loadData()
  }, 5000)
}

function onSearch() {
  page.value = 1
  loadData().then(ensurePolling)
}

function onSizeChange() {
  page.value = 1
  loadData().then(ensurePolling)
}

function goResume(resumeId: number) {
  router.push(`/resume/detail/${resumeId}?from=recording`)
}

function goSummary(row: RecordingListItem) {
  router.push({ path: `/summary/${row.id}`, query: { from: 'recording' } })
}

// ---------------- 上传 ----------------
const uploading = ref(false)
const upload = reactive({
  visible: false,
  file: null as File | null,
  resumeId: undefined as number | undefined,
  positionId: undefined as number | undefined,
  interviewDate: null as Date | null,
  interviewer: '',
})

function openUpload() {
  upload.visible = true
}

function onPickFile(file: any) {
  upload.file = file?.raw || null
}

function onRemoveFile() {
  upload.file = null
}

async function doUpload() {
  if (!upload.file) return ElMessage.warning('请选择录音文件')
  if (!upload.resumeId) return ElMessage.warning('请选择关联候选人')
  uploading.value = true
  try {
    const interviewDate = upload.interviewDate ? formatDateOnly(upload.interviewDate) : null
    await uploadRecordingApi({
      file: upload.file,
      resume_id: upload.resumeId,
      position_id: upload.positionId ?? null,
      interview_date: interviewDate,
      interviewer: upload.interviewer || null,
    })
    ElMessage.success('上传成功，已自动开始转写')
    upload.visible = false
    upload.file = null
    await loadData()
    ensurePolling()
  } catch {
    // 拦截器已提示
  } finally {
    uploading.value = false
  }
}

function formatDateOnly(d: Date) {
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

// ---------------- 播放 ----------------
const audioRef = ref<HTMLAudioElement | null>(null)
const playing = ref(false)
const cur = ref(0)
const dur = ref(0)
const vol = ref(80)

const player = reactive({
  visible: false,
  audioUrl: '',
  audioError: false,
  info: {
    id: 0,
    resume_id: 0,
    position_id: null as number | null,
    file_name: '',
    duration: null as number | null,
  },
})

function normalizeFileUrl(filePath: string) {
  const p = String(filePath || '').replace(/\\/g, '/')
  if (!p) return ''
  if (p.startsWith('http://') || p.startsWith('https://')) return p
  return p.startsWith('/') ? p : `/${p}`
}

async function openPlayer(row: RecordingListItem) {
  player.audioError = false
  player.visible = true
  player.audioUrl = ''
  player.info = {
    id: row.id,
    resume_id: row.resume_id,
    position_id: row.position_id ?? null,
    file_name: row.file_name,
    duration: row.duration ?? null,
  }

  // 拉详情：补齐 file_path / file_size
  try {
    const resp = await getRecordingDetailApi(row.id)
    const d = resp.data?.data as RecordingDetail | undefined
    if (d) {
      player.info.duration = d.duration ?? player.info.duration
      player.audioUrl = normalizeFileUrl(d.file_path)
      // 列表可能没有 file_size，详情回来后补上
      const idx = tableData.value.findIndex((x) => x.id === row.id)
      if (idx >= 0) tableData.value[idx].file_size = d.file_size
    }
  } catch {
    player.audioUrl = ''
  }

  await nextTick()
  stopAudio()
  if (audioRef.value) {
    audioRef.value.volume = vol.value / 100
    audioRef.value.onerror = () => {
      player.audioError = true
    }
  }
}

function stopAudio() {
  const a = audioRef.value
  if (!a) return
  a.pause()
  playing.value = false
  cur.value = 0
  dur.value = Number.isFinite(a.duration) ? a.duration : dur.value
  a.currentTime = 0
}

function togglePlay() {
  const a = audioRef.value
  if (!a) return
  if (!player.audioUrl) {
    player.audioError = true
    return
  }
  if (playing.value) {
    a.pause()
    playing.value = false
  } else {
    a
      .play()
      .then(() => {
        playing.value = true
      })
      .catch(() => {
        player.audioError = true
      })
  }
}

function onMeta() {
  const a = audioRef.value
  if (!a) return
  dur.value = Number.isFinite(a.duration) ? a.duration : 0
}

function onTick() {
  const a = audioRef.value
  if (!a) return
  cur.value = a.currentTime || 0
}

function onEnded() {
  playing.value = false
}

function onSeek() {
  const a = audioRef.value
  if (!a) return
  a.currentTime = cur.value
}

function onVol() {
  const a = audioRef.value
  if (!a) return
  a.volume = vol.value / 100
}

function formatClock(s: number) {
  const sec = Math.max(0, Math.floor(s || 0))
  const h = String(Math.floor(sec / 3600)).padStart(2, '0')
  const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0')
  const ss = String(sec % 60).padStart(2, '0')
  return `${h}:${m}:${ss}`
}

// ---------------- 转写/文字稿 ----------------
async function onTranscribe(row: RecordingListItem) {
  try {
    await startTranscribeApi(row.id)
    ElMessage.success('已开始转写')
    // 立即把状态置为转写中（更符合原型反馈）
    row.transcript_status = 1
    ensurePolling()
  } catch {
    // 拦截器已提示
  }
}

const trans = reactive({
  visible: false,
  editing: false,
  saving: false,
  text: '',
  info: {
    id: 0,
    resume_id: 0,
    position_id: null as number | null,
    duration: null as number | null,
    interview_date: '' as string | null,
  },
})

async function openTranscript(row: RecordingListItem) {
  trans.visible = true
  trans.editing = false
  trans.text = ''
  trans.info = {
    id: row.id,
    resume_id: row.resume_id,
    position_id: row.position_id ?? null,
    duration: row.duration ?? null,
    interview_date: (row as any).interview_date ?? null,
  }
  try {
    const resp = await getTranscriptApi(row.id)
    trans.text = String(resp.data?.data?.transcript || '')
  } catch {
    trans.text = ''
  }
}

function toggleEdit() {
  trans.editing = !trans.editing
}

async function saveTranscript() {
  if (!trans.info.id) return
  trans.saving = true
  try {
    await updateTranscriptApi(trans.info.id, trans.text || '')
    ElMessage.success('文字稿已保存')
    trans.editing = false
  } catch {
    // 拦截器已提示
  } finally {
    trans.saving = false
  }
}

// ---------------- 摘要 ----------------
const summaryLoading = ref(false)
const summaryLoadingIds = ref<Set<number>>(new Set())

function formatSummaryText(data: any) {
  if (!data) return '暂无摘要内容。'
  const lines: string[] = []
  if (data.summary_overview) lines.push(`摘要概览：\n${data.summary_overview}`)
  const list = (label: string, arr: any) => {
    if (Array.isArray(arr) && arr.length) lines.push(`${label}：\n- ${arr.map(String).join('\n- ')}`)
  }
  list('亮点', data.highlights)
  list('风险点', data.concerns)
  list('技术能力', data.technical_skills)
  list('软技能', data.soft_skills)
  list('候选人提问', data.candidate_questions)
  if (Array.isArray(data.key_qa) && data.key_qa.length) {
    lines.push('关键问答：')
    data.key_qa.forEach((x: any, i: number) => {
      lines.push(`${i + 1}. Q：${x.question || ''}`)
      lines.push(`   A：${x.answer_summary || ''}`)
      if (x.answer_quality) lines.push(`   质量：${x.answer_quality}`)
    })
  }
  return lines.join('\n\n') || '暂无摘要内容。'
}

async function generateSummary(row: any) {
  if (!row?.id) return
  summaryLoading.value = true
  summaryLoadingIds.value.add(Number(row.id))
  try {
    ElMessage.info('正在生成摘要...')
    const resp = await generateSummaryApi(row.id)
    const txt = formatSummaryText(resp.data?.data)
    await ElMessageBox.alert(txt, '面试摘要', { confirmButtonText: '知道了', customClass: 'summary-dialog' })
  } catch {
    ElMessage.warning('生成摘要失败（可能未完成转写或服务异常）')
  } finally {
    summaryLoading.value = false
    summaryLoadingIds.value.delete(Number(row.id))
  }
}

// ---------------- 删除 ----------------
async function onDelete(row: RecordingListItem) {
  await ElMessageBox.confirm(`确认删除录音「${row.file_name}」吗？`, '提示', {
    type: 'warning',
    confirmButtonText: '删除',
    cancelButtonText: '取消',
  })
  try {
    await deleteRecordingApi(row.id)
    ElMessage.success('删除成功')
    await loadData()
  } catch {
    // 拦截器已提示
  }
}

onMounted(async () => {
  try {
    const rr = await getResumeListApi({ page: 1, page_size: 200 })
    resumes.value = rr.data?.list || []
  } catch {
    resumes.value = []
  }
  try {
    const pr = await getPositionListApi({ page: 1, page_size: 200 })
    positions.value = pr.data?.data?.list || []
  } catch {
    positions.value = []
  }
  await loadData()
  ensurePolling()
})

onUnmounted(() => {
  if (pollTimer.value != null) window.clearInterval(pollTimer.value)
  pollTimer.value = null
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

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}

.filters {
  display: inline-flex;
  gap: 10px;
  flex-wrap: wrap;
}

.filter {
  width: 180px;
}

.table {
  border-radius: 8px;
}

.link {
  padding: 0;
}

.ops {
  display: inline-flex;
  gap: 8px;
  white-space: nowrap;
}

.pagination {
  margin-top: 12px;
  display: flex;
  justify-content: flex-end;
}

.status-tag {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.dlg-form {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.field-label {
  font-size: 12px;
  color: #606266;
  font-weight: 700;
}

.player-info {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px 16px;
  margin-bottom: 12px;
}

.pi-line {
  color: #606266;
  font-size: 13px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.k {
  color: #909399;
}

.audio-box {
  display: flex;
  flex-direction: column;
  align-items: center; /* 播放器居中 */
  gap: 12px;
}

.controls {
  width: 100%;
  max-width: 640px;
  display: grid;
  grid-template-columns: 120px 1fr 160px;
  gap: 12px;
  align-items: center;
}

.prog .time {
  margin-top: 6px;
  text-align: center;
  color: #606266;
  font-size: 12px;
  white-space: nowrap;
}

.vol {
  display: flex;
  align-items: center;
  gap: 8px;
}

.vol-label {
  width: 40px;
  color: #606266;
  font-size: 12px;
  white-space: nowrap;
}

.warn {
  width: 100%;
  max-width: 640px;
  color: #f56c6c;
  font-size: 12px;
  line-height: 1.6;
}

.trans-info {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
  margin-bottom: 10px;
  color: #606266;
  font-size: 13px;
}

.ti-item {
  white-space: nowrap;
}

.trans-read {
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 12px;
  min-height: 380px;
  color: #303133;
  line-height: 1.7;
  white-space: pre-wrap;
}
</style>

<style>
.summary-dialog .el-message-box__message {
  white-space: pre-wrap;
  max-height: 60vh;
  overflow-y: auto;
  text-align: left;
  line-height: 1.65;
}
</style>

