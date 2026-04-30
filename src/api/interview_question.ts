import request, { type ApiResponse } from '../utils/request'

export interface QuestionGenerateRequest {
  mode: string
  position_id?: number | null
  resume_id?: number | null
  question_types: string[]
  difficulty: string
  count?: number
  with_answer?: boolean
}

/** 生成面试题 */
export function generateQuestionsApi(payload: QuestionGenerateRequest) {
  return request.post<ApiResponse<unknown>>('/api/v1/questions/generate', payload)
}

export interface QuestionItem {
  id: number
  question_type: string
  difficulty: string
  question_content: string
  reference_answer?: string | null
  scoring_points?: unknown
  source?: string | null
}

export interface QuestionGenerateResponse {
  questions: QuestionItem[]
}

export interface QuestionUpdateRequest {
  question_content: string
  reference_answer?: string | null
  scoring_points?: unknown
  difficulty: string
  question_type: string
}

export function updateQuestionApi(questionId: number, payload: QuestionUpdateRequest) {
  return request.put<ApiResponse<unknown>>(`/api/v1/questions/${questionId}`, payload)
}

export function deleteQuestionApi(questionId: number) {
  return request.delete<ApiResponse<unknown>>(`/api/v1/questions/${questionId}`)
}

export function saveQuestionsToBankApi(questionIds: number[]) {
  return request.post<ApiResponse<unknown>>('/api/v1/questions/save-to-bank', { question_ids: questionIds })
}
