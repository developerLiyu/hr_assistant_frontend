<template>
  <div class="page">
    <h2 class="title">岗位管理</h2>

    <el-card class="search-card" shadow="never">
      <el-form :model="searchForm" inline>
        <el-form-item label="岗位名称">
          <el-input v-model="searchForm.keyword" placeholder="请输入岗位名称" clearable style="width: 220px" />
        </el-form-item>

        <el-form-item label="部门">
          <el-select
            v-model="searchForm.department"
            placeholder="全部部门"
            clearable
            filterable
            style="width: 180px"
          >
            <el-option v-for="d in departmentOptions" :key="d" :label="d" :value="d" />
          </el-select>
        </el-form-item>

        <el-form-item label="状态">
          <el-select v-model="searchForm.status" placeholder="全部" clearable style="width: 160px">
            <el-option label="全部" value="" />
            <el-option label="开放招聘" value="1" />
            <el-option label="暂停招聘" value="2" />
            <el-option label="已关闭" value="3" />
          </el-select>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" :icon="Search" @click="onSearch">搜索</el-button>
          <el-button :icon="Refresh" @click="onReset">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <div class="toolbar">
      <el-button type="primary" :icon="Plus" @click="toCreate">新建岗位</el-button>
    </div>

    <el-table
      v-loading="loading"
      :data="tableData"
      stripe
      border
      class="table"
      highlight-current-row
    >
      <!-- 至少保留一列不写死宽度，表格才能自适应铺满剩余空间 -->
      <el-table-column prop="position_name" label="岗位名称" min-width="160" show-overflow-tooltip />
      <el-table-column prop="department" label="所属部门" width="120" />
      <el-table-column prop="headcount" label="招聘人数" width="100" align="center" />
      <el-table-column prop="salary_range" label="薪资范围" width="120" />
      <el-table-column label="状态" width="120">
        <template #default="{ row }">
          <el-tag :type="statusTagType(row.status)">
            {{ row.status_name || statusText(row.status) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="created_at" label="创建时间" width="120">
        <template #default="{ row }">
          {{ formatDate(row.created_at) }}
        </template>
      </el-table-column>

      <el-table-column fixed="right" label="操作" width="220">
        <template #default="{ row }">
          <div class="actions">
            <el-button link :icon="View" @click="onView(row)">查看</el-button>
            <el-button link :icon="Edit" @click="toEdit(row)">编辑</el-button>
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

    <el-dialog v-model="viewVisible" title="岗位详情" width="680px">
      <el-descriptions :column="2" border>
        <el-descriptions-item label="岗位名称">{{ viewRow?.position_name }}</el-descriptions-item>
        <el-descriptions-item label="所属部门">{{ viewRow?.department }}</el-descriptions-item>
        <el-descriptions-item label="招聘人数">{{ viewRow?.headcount }}</el-descriptions-item>
        <el-descriptions-item label="薪资范围">{{ viewRow?.salary_range || '-' }}</el-descriptions-item>
        <el-descriptions-item label="工作地点">{{ viewRow?.work_location || '-' }}</el-descriptions-item>
        <el-descriptions-item label="状态">
          {{ viewRow ? (viewRow.status_name || statusText(viewRow.status)) : '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ viewRow ? formatDate(viewRow.created_at) : '-' }}</el-descriptions-item>
        <el-descriptions-item label="更新时间">{{ viewRow ? formatDate(viewRow.updated_at) : '-' }}</el-descriptions-item>
      </el-descriptions>

      <el-divider content-position="left">岗位职责</el-divider>
      <div class="pre">{{ viewRow?.job_description }}</div>
      <el-divider content-position="left">任职要求</el-divider>
      <div class="pre">{{ viewRow?.requirements }}</div>

      <template #footer>
        <el-button @click="viewVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Edit, Plus, Refresh, Search, View } from '@element-plus/icons-vue'

import { deletePositionApi, getPositionDetailApi, getPositionListApi, type PositionItem } from '../api/position'

const router = useRouter()

const loading = ref(false)
const tableData = ref<PositionItem[]>([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(10)

const departmentOptions = ref<string[]>([])

const searchForm = reactive({
  keyword: '',
  department: '',
  status: '',
})

const viewVisible = ref(false)
const viewRow = ref<PositionItem | null>(null)

const staticDepartments = ['技术部', '产品部', '设计部', '市场部', '人力资源部', '财务部']

onMounted(async () => {
  await loadDepartments()
  await loadData()
})

async function loadDepartments() {
  // 后端暂未提供“部门列表”接口：这里通过列表数据提取部门，并与固定部门合并
  const merged = new Set<string>(staticDepartments)
  try {
    const resp = await getPositionListApi({ page: 1, page_size: 50 })
    resp.data.data.list.forEach((it) => merged.add(it.department))
  } catch {
    // 忽略：接口异常时使用固定部门
  }
  departmentOptions.value = Array.from(merged)
}

function normalizeParams() {
  return {
    keyword: searchForm.keyword?.trim() || undefined,
    department: searchForm.department || undefined,
    status: searchForm.status ? searchForm.status : undefined, // 后端参数是 Optional[str]
    page: currentPage.value,
    page_size: pageSize.value,
  }
}

async function loadData() {
  loading.value = true
  try {
    const resp = await getPositionListApi(normalizeParams())
    tableData.value = resp.data.data.list || []
    total.value = resp.data.data.pagination?.total || 0
  } catch {
    // mock 回退数据（便于页面联调/展示）
    const mock: PositionItem[] = [
      {
        id: 1,
        position_name: '高级Java开发工程师',
        department: '技术部',
        job_description: '负责核心业务开发与优化。',
        requirements: '熟悉Java/Spring生态，具备良好编码习惯。',
        salary_range: '25k-40k',
        work_location: '北京',
        headcount: 2,
        status: 1,
        status_name: '开放招聘',
        created_at: '2024-01-15T00:00:00',
        updated_at: '2024-01-15T00:00:00',
      },
      {
        id: 2,
        position_name: '产品经理',
        department: '产品部',
        job_description: '负责产品需求分析与迭代。',
        requirements: '具备较强沟通与推动能力。',
        salary_range: '30k-50k',
        work_location: '上海',
        headcount: 1,
        status: 2,
        status_name: '暂停招聘',
        created_at: '2024-01-10T00:00:00',
        updated_at: '2024-01-10T00:00:00',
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
  searchForm.department = ''
  searchForm.status = ''
  currentPage.value = 1
  loadData()
}

function onSizeChange() {
  currentPage.value = 1
  loadData()
}

function toCreate() {
  router.push('/position/create')
}

function toEdit(row: PositionItem) {
  router.push(`/position/edit/${row.id}`)
}

function formatDate(v?: string) {
  if (!v) return '-'
  // 后端返回 datetime，常见为 ISO 字符串
  return String(v).slice(0, 10)
}

function statusText(status: number) {
  return status === 1 ? '开放招聘' : status === 2 ? '暂停招聘' : status === 3 ? '已关闭' : '未知'
}

function statusTagType(status: number) {
  if (status === 1) return 'success'
  if (status === 2) return 'warning'
  return 'info'
}

async function onDelete(row: PositionItem) {
  await ElMessageBox.confirm(`确认删除岗位「${row.position_name}」吗？`, '提示', {
    type: 'warning',
    confirmButtonText: '删除',
    cancelButtonText: '取消',
  })
  await deletePositionApi(row.id)
  ElMessage.success('删除成功')
  // 删除后如果当前页无数据，回到上一页
  if (tableData.value.length <= 1 && currentPage.value > 1) currentPage.value -= 1
  await loadData()
}

async function onView(row: PositionItem) {
  try {
    const resp = await getPositionDetailApi(row.id)
    viewRow.value = resp.data.data
  } catch {
    viewRow.value = row
  }
  viewVisible.value = true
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
  justify-content: flex-start;
}

.table {
  border-radius: 8px;
  width: 100%;
}

.actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}

.pagination {
  display: flex;
  justify-content: flex-end;
}

.pre {
  white-space: pre-wrap;
  line-height: 1.7;
  color: #303133;
}
</style>

