<template>
  <div class="page">
    <el-breadcrumb separator="/">
      <el-breadcrumb-item>岗位管理</el-breadcrumb-item>
      <el-breadcrumb-item>{{ isEdit ? '编辑岗位' : '新建岗位' }}</el-breadcrumb-item>
    </el-breadcrumb>

    <el-card class="card" shadow="never">
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="100px"
        label-position="right"
      >
        <el-form-item label="岗位名称" prop="position_name" required>
          <el-input
            v-model="form.position_name"
            placeholder="请输入岗位名称"
            maxlength="100"
            show-word-limit
          />
        </el-form-item>

        <el-form-item label="所属部门" prop="department" required>
          <el-select v-model="form.department" placeholder="请选择部门" filterable style="width: 100%">
            <el-option v-for="d in departments" :key="d" :label="d" :value="d" />
          </el-select>
        </el-form-item>

        <el-form-item label="工作地点">
          <el-input v-model="form.work_location" placeholder="请输入工作地点" />
        </el-form-item>

        <el-form-item label="招聘人数">
          <el-input-number v-model="form.headcount" :min="1" :max="100" :step="1" />
        </el-form-item>

        <el-form-item label="薪资范围">
          <div class="salary">
            <el-input v-model="salaryMin" style="width: 100px" placeholder="如：25" />
            <span class="sep">-</span>
            <el-input v-model="salaryMax" style="width: 100px" placeholder="如：40" />
            <span class="k">K</span>
          </div>
        </el-form-item>

        <el-form-item label="岗位职责" prop="job_description" required>
          <el-input
            v-model="form.job_description"
            type="textarea"
            :rows="6"
            placeholder="请输入岗位职责描述"
            maxlength="5000"
            show-word-limit
          />
        </el-form-item>

        <el-form-item label="任职要求" prop="requirements" required>
          <el-input
            v-model="form.requirements"
            type="textarea"
            :rows="6"
            placeholder="请输入任职要求"
            maxlength="5000"
            show-word-limit
          />
        </el-form-item>

        <el-form-item label="岗位状态">
          <el-radio-group v-model="form.status">
            <el-radio :value="1">开放招聘</el-radio>
            <el-radio :value="2">暂停招聘</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item>
          <el-button @click="onCancel">取消</el-button>
          <el-button type="primary" :loading="saving" @click="onSave">保存</el-button>
        </el-form-item>
      </el-form>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'

import {
  createPositionApi,
  getPositionDetailApi,
  updatePositionApi,
  type PositionItem,
} from '../api/position'

const router = useRouter()
const route = useRoute()

const id = computed(() => Number(route.params.id))
const isEdit = computed(() => Number.isFinite(id.value) && id.value > 0)

const saving = ref(false)
const formRef = ref<FormInstance>()

const departments = ['技术部', '产品部', '设计部', '市场部', '人力资源部', '财务部']

const form = reactive({
  position_name: '',
  department: '',
  work_location: '',
  headcount: 1,
  salary_range: '',
  job_description: '',
  requirements: '',
  status: 1,
})

const salaryMin = ref('')
const salaryMax = ref('')

watch([salaryMin, salaryMax], () => {
  const min = salaryMin.value.trim()
  const max = salaryMax.value.trim()
  if (!min && !max) {
    form.salary_range = ''
    return
  }
  if (min && max) form.salary_range = `${min}k-${max}k`
  else form.salary_range = min ? `${min}k` : `${max}k`
})

const rules: FormRules = {
  position_name: [{ required: true, message: '请输入岗位名称', trigger: 'blur' }],
  department: [{ required: true, message: '请选择所属部门', trigger: 'change' }],
  job_description: [
    { required: true, message: '岗位职责不能少于10个字符', trigger: 'blur' },
    { min: 10, message: '岗位职责不能少于10个字符', trigger: 'blur' },
  ],
  requirements: [
    { required: true, message: '任职要求不能少于10个字符', trigger: 'blur' },
    { min: 10, message: '任职要求不能少于10个字符', trigger: 'blur' },
  ],
}

onMounted(async () => {
  if (!isEdit.value) return
  await loadDetail()
})

async function loadDetail() {
  const resp = await getPositionDetailApi(id.value)
  const data = resp.data.data as PositionItem
  form.position_name = data.position_name || ''
  form.department = data.department || ''
  form.work_location = (data.work_location as string) || ''
  form.headcount = data.headcount ?? 1
  form.job_description = data.job_description || ''
  form.requirements = data.requirements || ''
  form.status = data.status ?? 1
  form.salary_range = (data.salary_range as string) || ''

  // 解析薪资范围（如：25k-40k）
  const m = String(form.salary_range || '').match(/(\d+)\s*[kK]\s*-\s*(\d+)\s*[kK]/)
  if (m) {
    salaryMin.value = m[1]
    salaryMax.value = m[2]
  } else {
    salaryMin.value = ''
    salaryMax.value = ''
  }
}

function onCancel() {
  router.push('/position')
}

async function onSave() {
  if (saving.value) return
  await formRef.value?.validate(async (valid) => {
    if (!valid) return
    saving.value = true
    try {
      const payloadBase = {
        position_name: form.position_name.trim(),
        department: form.department,
        work_location: form.work_location?.trim() || undefined,
        headcount: form.headcount,
        salary_range: form.salary_range?.trim() || undefined,
        job_description: form.job_description,
        requirements: form.requirements,
        status: form.status,
      }

      if (isEdit.value) {
        await updatePositionApi({ id: id.value, ...payloadBase })
        ElMessage.success('保存成功')
      } else {
        await createPositionApi(payloadBase)
        ElMessage.success('创建成功')
      }
      router.push('/position')
    } finally {
      saving.value = false
    }
  })
}
</script>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.card {
  max-width: 800px;
  margin: 0 auto;
  border-radius: 8px;
  padding: 0;
}

.card :deep(.el-card__body) {
  padding: 20px 40px;
}

.salary {
  display: inline-flex;
  align-items: center;
}

.sep {
  margin: 0 10px;
  color: #909399;
}

.k {
  margin-left: 8px;
  color: #909399;
}
</style>

