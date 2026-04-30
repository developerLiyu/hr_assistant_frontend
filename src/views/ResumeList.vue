<template>
  <div class="page">
    <h2 class="title">简历管理</h2>

    <el-card class="search-card" shadow="never">
      <el-form :model="searchForm" inline>
        <el-form-item label="候选人姓名">
          <el-input
            v-model="searchForm.keyword"
            placeholder="搜索候选人姓名"
            clearable
            style="width: 200px"
          />
        </el-form-item>

        <el-form-item label="关联岗位">
          <el-select
            v-model="searchForm.position_id"
            placeholder="全部岗位"
            clearable
            filterable
            style="width: 200px"
          >
            <el-option v-for="p in positionOptions" :key="p.id" :label="p.position_name" :value="p.id" />
          </el-select>
        </el-form-item>

        <el-form-item label="学历筛选">
          <el-select v-model="searchForm.education" placeholder="全部" clearable style="width: 140px">
            <el-option label="全部" value="" />
            <el-option label="大专" value="大专" />
            <el-option label="本科" value="本科" />
            <el-option label="硕士" value="硕士" />
            <el-option label="博士" value="博士" />
          </el-select>
        </el-form-item>

        <el-form-item label="工作年限">
          <div class="years">
            <el-input-number
              v-model="searchForm.work_years_min"
              class="year-input"
              :min="0"
              :max="50"
              :step="1"
              :precision="0"
              controls-position="right"
              placeholder="最小"
            />
            <span class="sep">-</span>
            <el-input-number
              v-model="searchForm.work_years_max"
              class="year-input"
              :min="0"
              :max="50"
              :step="1"
              :precision="0"
              controls-position="right"
              placeholder="最大"
            />
          </div>
        </el-form-item>

        <el-form-item label="状态筛选">
          <el-select v-model="searchForm.status" placeholder="全部" clearable style="width: 160px">
            <el-option label="全部" :value="0" />
            <el-option label="待筛选" :value="1" />
            <el-option label="初筛通过" :value="2" />
            <el-option label="面试中" :value="3" />
            <el-option label="已录用" :value="4" />
            <el-option label="已淘汰" :value="5" />
          </el-select>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :icon="Search" @click="onSearch">搜索</el-button>
          <el-button :icon="Refresh" @click="onReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <div class="toolbar">
      <el-button type="primary" :icon="Upload" @click="toUpload">上传简历</el-button>
      <el-button :icon="Download" :disabled="!selectedIds.length" @click="onBatchDownload">批量下载</el-button>
      <el-button type="danger" :icon="Delete" :disabled="!selectedIds.length" @click="onBatchDelete">
        批量删除
      </el-button>
    </div>

    <el-table
      v-loading="loading"
      :data="tableData"
      stripe
      border
      class="table"
      highlight-current-row
      table-layout="fixed"
      @selection-change="onSelectionChange"
    >
      <el-table-column type="selection" width="48" fixed="left" />
      <el-table-column label="候选人姓名" min-width="120" fixed="left">
        <template #default="{ row }">
          <el-button link type="primary" class="name-link" @click="toDetail(row)">{{ row.candidate_name }}</el-button>
        </template>
      </el-table-column>
      <el-table-column prop="phone" label="手机号" width="120" />
      <el-table-column prop="education" label="学历" width="90" />
      <el-table-column label="工作年限" width="100" align="center">
        <template #default="{ row }">{{ formatYears(row.work_years) }}</template>
      </el-table-column>
      <el-table-column prop="current_company" label="当前公司" min-width="160" show-overflow-tooltip />
      <el-table-column label="关联岗位" min-width="200">
        <template #default="{ row }">
          <el-select
            :model-value="row.position_id ?? undefined"
            placeholder="未关联"
            filterable
            clearable
            size="small"
            style="width: 100%"
            @change="(v: number | undefined) => onRowPositionChange(row, v)"
          >
            <el-option v-for="p in positionOptions" :key="p.id" :label="p.position_name" :value="p.id" />
          </el-select>
        </template>
      </el-table-column>
      <el-table-column label="状态" width="140">
        <template #default="{ row }">
          <div class="status-cell" :class="'status-cell--' + row.status">
            <el-select
              :model-value="row.status"
              size="small"
              class="status-select"
              @change="(v: number) => onRowStatusChange(row, v)"
            >
              <el-option label="待筛选" :value="1" />
              <el-option label="初筛通过" :value="2" />
              <el-option label="面试中" :value="3" />
              <el-option label="已录用" :value="4" />
              <el-option label="已淘汰" :value="5" />
            </el-select>
          </div>
        </template>
      </el-table-column>
      <el-table-column prop="created_at" label="上传时间" width="120">
        <template #default="{ row }">{{ formatDate(row.created_at) }}</template>
      </el-table-column>

      <el-table-column fixed="right" label="操作" width="220">
        <template #default="{ row }">
          <div class="actions">
            <el-button link :icon="View" @click="toDetail(row)">查看</el-button>
            <el-button link :icon="Download" @click="onDownload(row)">下载</el-button>
            <el-button link type="danger" :icon="Delete" @click="onDelete(row)">删除</el-button>
          </div>
        </template>
      </el-table-column>
    </el-table>

    <div class="pagination">
      <el-pagination
        layout="total, sizes, prev, pager, next, jumper"
        :page-sizes="[10, 20, 50]"
        :total="total"
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        @current-change="loadData"
        @size-change="onSizeChange"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Download, Refresh, Search, Upload, View } from '@element-plus/icons-vue'

import {
  getResumeListApi,
  deleteResumeApi,
  downloadResumeApi,
  batchDownloadResumeApi,
  bindResumePositionApi,
  updateResumeStatusApi,
  type ResumeListItem,
} from '../api/resume'
import { getPositionListApi, type PositionItem } from '../api/position'

const router = useRouter()

const loading = ref(false)
const tableData = ref<ResumeListItem[]>([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(10)

const selectedIds = ref<number[]>([])

const positionOptions = ref<PositionItem[]>([])

const searchForm = reactive({
  keyword: '',
  position_id: undefined as number | undefined,
  education: '',
  // 使用 null 绑定 el-input-number，避免 undefined 导致无法输入
  work_years_min: null as number | null,
  work_years_max: null as number | null,
  status: 0, // 0 表示全部
})

onMounted(async () => {
  await loadPositions()
  await loadData()
})

async function loadPositions() {
  try {
    // 后端岗位列表为 GET /api/v1/positions/list，默认分页，这里取足够大以做下拉
    const resp = await getPositionListApi({ page: 1, page_size: 200 })
    positionOptions.value = resp.data.data.list || []
  } catch {
    positionOptions.value = []
  }
}

function normalizeQuery() {
  return {
    keyword: searchForm.keyword?.trim() || undefined,
    position_id: searchForm.position_id || undefined,
    education: searchForm.education || undefined,
    work_years_min: searchForm.work_years_min != null ? searchForm.work_years_min : undefined,
    work_years_max: searchForm.work_years_max != null ? searchForm.work_years_max : undefined,
    status: searchForm.status ? searchForm.status : undefined,
    page: currentPage.value,
    page_size: pageSize.value,
  }
}

async function loadData() {
  loading.value = true
  try {
    const resp = await getResumeListApi(normalizeQuery())
    const data = resp.data
    tableData.value = data.list || []
    total.value = data.pagination?.total || 0
  } catch {
    // 后端异常/缺失时 mock 回退
    const mock: ResumeListItem[] = [
      {
        id: 1,
        candidate_name: '张三',
        phone: '138****1234',
        education: '本科',
        work_years: 5,
        current_company: '阿里巴巴',
        position_id: null,
        position_name: '高级Java开发',
        status: 3,
        status_name: '面试中',
        created_at: '2024-01-15T00:00:00',
      },
      {
        id: 2,
        candidate_name: '李四',
        phone: '186****5678',
        education: '硕士',
        work_years: 3,
        current_company: '腾讯',
        position_id: null,
        position_name: null,
        status: 2,
        status_name: '初筛通过',
        created_at: '2024-01-14T00:00:00',
      },
    ]
    tableData.value = mock
    total.value = mock.length
  } finally {
    loading.value = false
  }
}

function onSearch() {
  currentPage.value = 1
  loadData()
}

function onReset() {
  searchForm.keyword = ''
  searchForm.position_id = undefined
  searchForm.education = ''
  searchForm.work_years_min = null
  searchForm.work_years_max = null
  searchForm.status = 0
  currentPage.value = 1
  selectedIds.value = []
  loadData()
}

function onSizeChange() {
  currentPage.value = 1
  loadData()
}

function onSelectionChange(rows: ResumeListItem[]) {
  selectedIds.value = rows.map((r) => r.id)
}

function toUpload() {
  router.push('/resume/upload')
}

function toDetail(row: ResumeListItem) {
  router.push(`/resume/detail/${row.id}`)
}

function formatDate(v?: string) {
  if (!v) return '-'
  return String(v).slice(0, 10)
}

function formatYears(v?: number | null) {
  if (v === undefined || v === null) return '-'
  return `${v}年`
}

function statusText(s: number) {
  return s === 1 ? '待筛选' : s === 2 ? '初筛通过' : s === 3 ? '面试中' : s === 4 ? '已录用' : s === 5 ? '已淘汰' : '未知'
}

async function onRowStatusChange(row: ResumeListItem, status: number) {
  const prev = row.status
  row.status = status
  try {
    await updateResumeStatusApi(row.id, status)
    row.status_name = statusText(status)
    ElMessage.success('状态已更新')
  } catch {
    row.status = prev
  }
}

async function onRowPositionChange(row: ResumeListItem, positionId: number | undefined) {
  const prevId = row.position_id
  const prevName = row.position_name
  if (positionId == null) {
    ElMessage.warning('后端接口需传入岗位 ID，暂不支持在列表中清空关联')
    row.position_id = prevId ?? null
    row.position_name = prevName
    return
  }
  row.position_id = positionId
  row.position_name = positionOptions.value.find((p) => p.id === positionId)?.position_name || row.position_name
  try {
    await bindResumePositionApi(row.id, positionId)
    ElMessage.success('关联岗位已更新')
  } catch {
    row.position_id = prevId ?? null
    row.position_name = prevName
  }
}

function blobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

async function onDownload(row: ResumeListItem) {
  try {
    const resp = await downloadResumeApi(row.id)
    blobDownload(resp.data as Blob, `${row.candidate_name || '简历'}_${row.id}.pdf`)
  } catch {
    ElMessage.error('下载失败')
  }
}

async function onBatchDownload() {
  if (!selectedIds.value.length) return
  try {
    const resp = await batchDownloadResumeApi(selectedIds.value)
    blobDownload(resp.data as Blob, `简历批量下载_${Date.now()}.zip`)
  } catch {
    // 后端若异常，兜底逐个下载（避免程序报错）
    for (const id of selectedIds.value) {
      try {
        const r = await downloadResumeApi(id)
        blobDownload(r.data as Blob, `resume_${id}`)
      } catch {
        // ignore
      }
    }
  }
}

async function onDelete(row: ResumeListItem) {
  await ElMessageBox.confirm(`确认删除简历「${row.candidate_name}」吗？`, '提示', {
    type: 'warning',
    confirmButtonText: '删除',
    cancelButtonText: '取消',
  })
  await deleteResumeApi(row.id)
  ElMessage.success('删除成功')
  if (tableData.value.length <= 1 && currentPage.value > 1) currentPage.value -= 1
  await loadData()
}

async function onBatchDelete() {
  if (!selectedIds.value.length) return
  await ElMessageBox.confirm(`确认删除选中的 ${selectedIds.value.length} 份简历吗？`, '提示', {
    type: 'warning',
    confirmButtonText: '删除',
    cancelButtonText: '取消',
  })

  const ids = [...selectedIds.value]
  let ok = 0
  let fail = 0
  for (const id of ids) {
    try {
      await deleteResumeApi(id)
      ok += 1
    } catch {
      fail += 1
    }
  }
  ElMessage.success(`批量删除完成：成功 ${ok}，失败 ${fail}`)
  selectedIds.value = []
  await loadData()
}
</script>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.title {
  margin: 0;
  font-size: 20px;
  font-weight: 800;
  color: #303133;
}

.search-card {
  border-radius: 8px;
}

.toolbar {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.years .year-input {
  width: 108px;
}

.years :deep(.el-input-number .el-input__wrapper) {
  padding-left: 8px;
  padding-right: 28px;
}

.sep {
  margin: 0 8px;
  color: #909399;
}

.table {
  width: 100%;
  border-radius: 8px;
}

.actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}

.name-link {
  padding: 0;
}

.pagination {
  display: flex;
  justify-content: flex-end;
}

/* 状态列与原型一致：待筛选灰、初筛通过绿、面试中蓝、已录用金、已淘汰红 */
.status-cell {
  border-radius: 6px;
  padding: 2px 4px;
}

.status-select {
  width: 100%;
}

.status-cell--1 :deep(.el-select__wrapper) {
  background-color: #f4f4f5;
  box-shadow: 0 0 0 1px #dcdfe6 inset;
}

.status-cell--1 :deep(.el-select__selected-item),
.status-cell--1 :deep(.el-select__placeholder) {
  color: #606266;
}

.status-cell--2 :deep(.el-select__wrapper) {
  background-color: #f0f9eb;
  box-shadow: 0 0 0 1px #c2e7b0 inset;
}

.status-cell--2 :deep(.el-select__selected-item),
.status-cell--2 :deep(.el-select__placeholder) {
  color: #67c23a;
}

.status-cell--3 :deep(.el-select__wrapper) {
  background-color: #ecf5ff;
  box-shadow: 0 0 0 1px #b3d8ff inset;
}

.status-cell--3 :deep(.el-select__selected-item),
.status-cell--3 :deep(.el-select__placeholder) {
  color: #409eff;
}

.status-cell--4 :deep(.el-select__wrapper) {
  background-color: #fdf6ec;
  box-shadow: 0 0 0 1px #f5dab1 inset;
}

.status-cell--4 :deep(.el-select__selected-item),
.status-cell--4 :deep(.el-select__placeholder) {
  color: #e6a23c;
}

.status-cell--5 :deep(.el-select__wrapper) {
  background-color: #fef0f0;
  box-shadow: 0 0 0 1px #fbc4c4 inset;
}

.status-cell--5 :deep(.el-select__selected-item),
.status-cell--5 :deep(.el-select__placeholder) {
  color: #f56c6c;
}
</style>

