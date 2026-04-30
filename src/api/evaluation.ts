import request, { type ApiResponse } from '../utils/request'

/** 根据简历ID获取评价历史（业务 404 等由调用方自行处理，不弹全局错误） */
export function getEvaluationHistoryApi(resumeId: number) {
  return request.get<ApiResponse<unknown>>(`/api/v1/evaluations/history/${resumeId}`, {
    skipBizErrorHandler: true,
  } as any)
}

export interface InterviewEvaluation {
  id?: number
  resume_id?: number
  recording_id?: number | null
  summary_id?: number | null
  professional_score: number
  professional_comment?: string | null
  logic_score: number
  logic_comment?: string | null
  communication_score: number
  communication_comment?: string | null
  learning_score: number
  learning_comment?: string | null
  teamwork_score: number
  teamwork_comment?: string | null
  culture_score: number
  culture_comment?: string | null
  total_score: number
  recommendation: string
  ai_comment?: string | null
  key_strengths?: string[] | string | null
  improvement_areas?: string[] | string | null
  hiring_suggestion?: string | null
  hr_comment?: string | null
  interviewer?: string | null
  interview_date?: string | null
  created_at?: string | null
  updated_at?: string | null
}

/** 评价列表：GET /api/v1/evaluations/list */
export function getEvaluationListApi() {
  return request.get<ApiResponse<InterviewEvaluation[]>>('/api/v1/evaluations/list')
}

/** AI生成面试评价（summary_id） */
export function generateEvaluationApi(summaryId: number) {
  return request.post<ApiResponse<InterviewEvaluation>>('/api/v1/evaluations/generate', undefined, {
    params: { summary_id: summaryId },
  })
}

/** 获取评价详情 */
export function getEvaluationDetailApi(id: number) {
  return request.get<ApiResponse<InterviewEvaluation>>(`/api/v1/evaluations/${id}`)
}

/** HR补充评价 */
export function updateHrCommentApi(id: number, hr_comment: string) {
  return request.put<ApiResponse<unknown>>(`/api/v1/evaluations/${id}/hr-comment`, { hr_comment })
}
