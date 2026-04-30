import axios from 'axios'
import { ElMessage } from 'element-plus'
import { getToken, clearToken } from './auth'
import router from '../router'

export interface ApiResponse<T = unknown> {
  code: number
  message: string
  data: T
}

const request = axios.create({
  baseURL: '',
  // 0 表示不设置超时，由浏览器等待服务端返回（长耗时接口如简历上传/解析）
  timeout: 0,
})

request.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

request.interceptors.response.use(
  (resp) => {
    const data = resp.data as ApiResponse
    const skipBiz = Boolean((resp.config as { skipBizErrorHandler?: boolean }).skipBizErrorHandler)
    if (typeof data?.code === 'number' && data.code !== 0 && !skipBiz) {
      const msg = data.message || '请求失败'
      ElMessage.error(msg)
      return Promise.reject(new Error(msg))
    }
    return resp
  },
  async (err) => {
    const status = err?.response?.status
    const msg = err?.response?.data?.detail || err?.message || '网络异常'
    if (status === 401) {
      clearToken()
      if (router.currentRoute.value.path !== '/login') {
        await router.replace('/login')
      }
    }
    ElMessage.error(msg)
    return Promise.reject(err)
  },
)

export default request

