<template>
  <div class="page">
    <el-breadcrumb separator="/">
      <el-breadcrumb-item>
        <a class="crumb-link" @click.prevent="goList">简历管理</a>
      </el-breadcrumb-item>
      <el-breadcrumb-item>上传简历</el-breadcrumb-item>
    </el-breadcrumb>

    <el-card class="upload-card" shadow="never">
      <el-upload
        class="uploader"
        drag
        multiple
        :auto-upload="false"
        :limit="100"
        accept=".pdf,.doc,.docx,.zip"
        :file-list="uploadFileList"
        :on-change="onFileChange"
        :on-remove="onRemove"
        :before-remove="beforeRemove"
      >
        <el-icon class="upload-icon" :size="36"><UploadFilled /></el-icon>
        <div class="el-upload__text">将文件拖到此处，或点击上传</div>
        <template #tip>
          <div class="tip">支持 PDF、Word 格式，单个文件不超过10MB（支持 ZIP 批量）。</div>
        </template>
      </el-upload>
    </el-card>

    <el-card class="config-card" shadow="never">
      <el-form inline>
        <el-form-item label="关联岗位">
          <el-select v-model="positionId" clearable filterable placeholder="可选择关联的岗位" style="width: 260px">
            <el-option v-for="p in positions" :key="p.id" :label="p.position_name" :value="p.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="自动解析">
          <el-switch v-model="autoParse" />
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="list-card" shadow="never">
      <el-table :data="rows" border stripe class="table" table-layout="fixed">
        <el-table-column prop="name" label="文件名" min-width="240" show-overflow-tooltip />
        <el-table-column prop="sizeText" label="文件大小" width="110" />
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="statusTag(row.status)">{{ statusText(row.status) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="进度" width="160">
          <template #default="{ row }">
            <el-progress v-if="row.status === 'uploading'" :percentage="row.progress" />
            <span v-else class="muted">-</span>
          </template>
        </el-table-column>
        <el-table-column fixed="right" label="操作" width="120">
          <template #default="{ row }">
            <div class="actions">
              <el-button
                link
                type="danger"
                :disabled="row.status !== 'pending'"
                @click="removeRow(row.uid)"
              >
                删除
              </el-button>
              <el-button v-if="row.status === 'failed' && row.error" link @click="showError(row.error)">原因</el-button>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <div class="footer">
      <el-button size="large" :disabled="!rows.length || uploading" @click="clearAll">清空列表</el-button>
      <el-button type="primary" size="large" :loading="uploading" :disabled="!rows.length" @click="startUpload">
        开始上传
      </el-button>
      <div v-if="summary.visible" class="summary">
        上传完成：成功 {{ summary.ok }} 份，失败 {{ summary.fail }} 份
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox, type UploadFile, type UploadFiles } from 'element-plus'
import { UploadFilled } from '@element-plus/icons-vue'

import { uploadResumesApi, reparseResumeApi } from '../api/resume'
import { getPositionListApi, type PositionItem } from '../api/position'

const router = useRouter()

type RowStatus = 'pending' | 'uploading' | 'parsing' | 'done' | 'failed'

interface Row {
  uid: string
  file: File
  name: string
  sizeText: string
  status: RowStatus
  progress: number
  resumeId?: number
  error?: string
}

const positions = ref<PositionItem[]>([])
const positionId = ref<number | undefined>(undefined)
const autoParse = ref(true)

const uploadFileList = ref<UploadFile[]>([])
const rows = ref<Row[]>([])

const uploading = ref(false)
const summary = ref({ visible: false, ok: 0, fail: 0 })

function goList() {
  router.push('/resume')
}

onMounted(async () => {
  try {
    const resp = await getPositionListApi({ page: 1, page_size: 200 })
    positions.value = resp.data.data.list || []
  } catch {
    positions.value = []
  }
})

function formatSize(size: number) {
  if (!size) return '0B'
  const mb = size / 1024 / 1024
  if (mb >= 1) return `${mb.toFixed(1)}MB`
  const kb = size / 1024
  return `${kb.toFixed(0)}KB`
}

function onFileChange(file: UploadFile, fileList: UploadFiles) {
  uploadFileList.value = [...fileList]
  const f = file.raw
  if (!f) return
  // 去重 uid
  const uid = String(file.uid)
  if (rows.value.some((r) => r.uid === uid)) return
  rows.value.push({
    uid,
    file: f,
    name: f.name,
    sizeText: formatSize(f.size),
    status: 'pending',
    progress: 0,
  })
  summary.value.visible = false
}

function onRemove(file: UploadFile) {
  removeRow(String(file.uid))
}

async function beforeRemove(file: UploadFile) {
  const row = rows.value.find((r) => r.uid === String(file.uid))
  if (row && row.status !== 'pending') {
    ElMessage.warning('仅“待上传”状态可删除')
    return false
  }
  return true
}

function removeRow(uid: string) {
  rows.value = rows.value.filter((r) => r.uid !== uid)
  uploadFileList.value = uploadFileList.value.filter((f) => String(f.uid) !== uid)
}

function clearAll() {
  rows.value = []
  uploadFileList.value = []
  summary.value = { visible: false, ok: 0, fail: 0 }
}

function statusTag(s: RowStatus) {
  if (s === 'pending') return 'info'
  if (s === 'uploading') return 'primary'
  if (s === 'parsing') return 'warning'
  if (s === 'done') return 'success'
  return 'danger'
}

function statusText(s: RowStatus) {
  if (s === 'pending') return '待上传'
  if (s === 'uploading') return '上传中'
  if (s === 'parsing') return '解析中'
  if (s === 'done') return '完成'
  return '失败'
}

function showError(msg: string) {
  ElMessageBox.alert(msg, '失败原因', { type: 'error' })
}

async function startUpload() {
  if (uploading.value) return
  uploading.value = true
  summary.value = { visible: false, ok: 0, fail: 0 }

  let ok = 0
  let fail = 0

  for (const row of rows.value) {
    if (row.status !== 'pending') continue
    row.status = 'uploading'
    row.progress = 10

    try {
      // 逐个上传，便于进度追踪；后端支持批量，这里用单文件也兼容
      row.progress = 40
      const resp = await uploadResumesApi([row.file], positionId.value)
      const r0 = resp.data?.results?.[0]
      if (!r0?.success) {
        row.status = 'failed'
        row.error = r0?.message || '上传失败'
        fail += 1
        continue
      }

      row.resumeId = r0.resume_id || undefined
      row.progress = 80

      if (autoParse.value && row.resumeId) {
        row.status = 'parsing'
        try {
          // 上传接口已自动解析；若后端后续逻辑调整，重新解析接口可兜底
          await reparseResumeApi(row.resumeId)
        } catch {
          // ignore
        }
      }

      row.status = 'done'
      row.progress = 100
      ok += 1
    } catch (e: any) {
      row.status = 'failed'
      row.error = e?.message || '上传异常'
      fail += 1
    }
  }

  uploading.value = false
  summary.value = { visible: true, ok, fail }
  ElMessage.success('上传流程已完成')
}
</script>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.crumb-link {
  color: #409eff;
  cursor: pointer;
}

.upload-card,
.config-card,
.list-card {
  border-radius: 8px;
}

.uploader :deep(.el-upload-dragger) {
  height: 200px;
  border: 1px dashed #dcdfe6;
  border-radius: 10px;
  transition: border-color 0.2s ease;
}

.uploader :deep(.el-upload-dragger:hover) {
  border-color: #409eff;
}

.upload-icon {
  color: #409eff;
  margin-bottom: 8px;
}

.tip {
  color: #909399;
  font-size: 12px;
  margin-top: 6px;
}

.table {
  width: 100%;
  border-radius: 8px;
}

.actions {
  display: inline-flex;
  gap: 8px;
  white-space: nowrap;
}

.muted {
  color: #c0c4cc;
}

.footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  flex-wrap: wrap;
}

.summary {
  color: #606266;
}
</style>

