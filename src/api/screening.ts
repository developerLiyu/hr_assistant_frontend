import request, { type ApiResponse } from '../utils/request'

export interface ScreeningMatchRequest {
  position_id?: number | null
  query?: string | null
  top_n: number
  filters?: {
    min_education?: string | null
    min_work_years?: number | null
    required_skills?: string[]
  } | null
}

/** 岗位匹配筛选（向量检索 + 岗位维度） */
export function screeningMatchApi(payload: ScreeningMatchRequest) {
  return request.post<ApiResponse<unknown>>('/api/v1/screening/match', payload)
}

/** 自定义筛选（以 query 文本向量化检索简历） */
export function screeningCustomApi(payload: ScreeningMatchRequest) {
  return request.post<ApiResponse<unknown>>('/api/v1/screening/custom', payload)
}

/** 批量标记筛选结果（通过/不通过） */
export function batchMarkApi(resumeIds: number[], status: number) {
  return request.patch<ApiResponse<unknown>>('/api/v1/screening/batch-mark', undefined, {
    params: { resume_ids: resumeIds.join(','), status },
  })
}
