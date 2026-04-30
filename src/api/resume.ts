import request, { type ApiResponse } from '../utils/request'

// 后端：POST /api/v1/resumes/list 直接返回 ResumeListResponse（无 code 包装）
export interface ResumeListItem {
  id: number
  candidate_name: string
  phone?: string | null // 后端已脱敏
  education?: string | null
  work_years?: number | null
  current_company?: string | null
  position_id?: number | null
  position_name?: string | null
  status: number
  status_name?: string
  created_at: string
}

export interface ResumePagination {
  page: number
  page_size: number
  total: number
  total_pages: number
}

export interface ResumeListResponseRaw {
  list: ResumeListItem[]
  pagination: ResumePagination
}

export interface ResumeListQuery {
  keyword?: string
  position_id?: number
  education?: string
  work_years_min?: number
  work_years_max?: number
  status?: number
  page: number
  page_size: number
}

export function getResumeListApi(payload: ResumeListQuery) {
  return request.post<ResumeListResponseRaw>('/api/v1/resumes/list', payload)
}

// 上传接口：POST /api/v1/resumes/upload（无 code 包装）
export interface UploadResult {
  file_name: string
  success: boolean
  message: string
  resume_id?: number | null
}

export interface BatchUploadResponseRaw {
  total: number
  success_count: number
  fail_count: number
  results: UploadResult[]
}

export async function uploadResumesApi(files: File[], positionId?: number) {
  const fd = new FormData()
  files.forEach((f) => fd.append('files', f))
  return request.post<BatchUploadResponseRaw>('/api/v1/resumes/upload', fd, {
    params: { position_id: positionId },
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

// 详情：GET /api/v1/resumes/detail/{id}（有 code 包装）
export interface ResumeDetail {
  id: number
  candidate_name: string
  phone?: string | null // 后端已脱敏
  email?: string | null
  education?: string | null
  school?: string | null
  major?: string | null
  work_years?: number | null
  current_company?: string | null
  current_position?: string | null
  skills?: string[] | null
  work_experience?: any[] | null
  project_experience?: any[] | null
  education_experience?: any[] | null
  resume_summary?: string | null
  file_name: string
  file_type: string
  file_size?: number | null
  position_id?: number | null
  position_name?: string | null
  status: number
  status_name?: string
  parse_status: number
  parse_status_name?: string
  created_at: string
  updated_at: string
}

export function getResumeDetailApi(id: number) {
  return request.get<ApiResponse<ResumeDetail>>(`/api/v1/resumes/detail/${id}`)
}

export function deleteResumeApi(id: number) {
  return request.delete<ApiResponse<null>>(`/api/v1/resumes/delete/${id}`)
}

export function bindResumePositionApi(id: number, positionId: number) {
  return request.put<ApiResponse<null>>(`/api/v1/resumes/bind_position/${id}`, undefined, {
    params: { position_id: positionId },
  })
}

export function updateResumeStatusApi(id: number, status: number) {
  return request.patch<ApiResponse<null>>(`/api/v1/resumes/status/${id}`, undefined, {
    params: { status },
  })
}

export function reparseResumeApi(id: number) {
  return request.put(`/api/v1/resumes/reparse/${id}`)
}

// 下载：文件流
export function downloadResumeApi(id: number) {
  return request.get(`/api/v1/resumes/download/${id}`, { responseType: 'blob' })
}

export function batchDownloadResumeApi(ids: number[]) {
  return request.get('/api/v1/resumes/batch-download', {
    params: { ids },
    // axios 默认会序列化成 ids[]=1&ids[]=2，FastAPI 对 list[int] 更偏好 ids=1&ids=2
    paramsSerializer: (params) => {
      const arr = (params?.ids as number[]) || []
      return arr.map((x) => `ids=${encodeURIComponent(String(x))}`).join('&')
    },
    responseType: 'blob',
  })
}

