<template>
  <div class="login-page">
    <div class="card">
      <div class="card-header">
        <div class="card-title">企业HR智能助手</div>
        <div class="card-sub">AI智能招聘全流程</div>
      </div>

      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" size="large">
        <el-form-item prop="username" label="用户名">
          <el-input v-model="form.username" placeholder="请输入用户名" :prefix-icon="User" />
        </el-form-item>
        <el-form-item prop="password" label="密码">
          <el-input
            v-model="form.password"
            placeholder="请输入密码"
            :prefix-icon="Lock"
            show-password
            type="password"
            @keyup.enter="onSubmit"
          />
        </el-form-item>

        <div class="row">
          <el-checkbox v-model="form.remember">记住我</el-checkbox>
        </div>

        <el-button class="submit" type="primary" :loading="loading" @click="onSubmit">
          登录
        </el-button>
      </el-form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { Lock, User } from '@element-plus/icons-vue'

import { loginApi } from '../api/system'
import { setRememberUsername, getRememberUsername, setToken } from '../utils/auth'

const router = useRouter()
const route = useRoute()

const loading = ref(false)
const formRef = ref<FormInstance>()

const form = reactive({
  username: '',
  password: '',
  remember: false,
})

const rules: FormRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '密码长度不能少于6位', trigger: 'blur' },
  ],
}

onMounted(() => {
  const saved = getRememberUsername()
  form.remember = saved.remember
  if (saved.username) form.username = saved.username
})

async function onSubmit() {
  if (loading.value) return
  await formRef.value?.validate(async (valid) => {
    if (!valid) return
    loading.value = true
    try {
      const resp = await loginApi({ username: form.username, password: form.password })
      const data = resp.data.data
      setToken(data.token)
      setRememberUsername(form.remember, form.username)
      ElMessage.success('登录成功')

      const redirect = (route.query.redirect as string) || '/dashboard'
      await router.replace(redirect)
    } catch {
      // 错误提示已在请求拦截器处理
    } finally {
      loading.value = false
    }
  })
}
</script>

<style scoped>
.login-page {
  height: 100vh;
  align-items: center;
  justify-content: center;
  display: flex;
  background: linear-gradient(180deg, #4ea4ff 0%, #4a9cff 100%);
}

.card {
  width: 420px;
  max-width: calc(100% - 48px);
  border-radius: 8px;
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
  padding: 34px 40px 28px;
  background: #fff;
}

.card-header {
  text-align: center;
  margin-bottom: 18px;
}

.card-title {
  font-size: 20px;
  font-weight: 800;
  color: #303133;
}

.card-sub {
  margin-top: 6px;
  font-size: 12px;
  color: #909399;
}

.row {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  margin: 6px 0 14px;
}

.submit {
  width: 100%;
}

@media (max-width: 768px) {
  .card {
    width: 360px;
    padding: 28px 24px 22px;
  }
}
</style>

