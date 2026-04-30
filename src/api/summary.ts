import request, { type ApiResponse } from '../utils/request'

export interface InterviewSummary {
  id: number
  recording_id: number
  resume_id: number
  summary_overview: string
  key_qa?: Array<{ question: string; answer_summary: string; answer_quality: string }> | null
  technical_skills?: string[] | null
  soft_skills?: string[] | null
  highlights?: string[] | null
  concerns?: string[] | null
  candidate_questions?: string[] | null
  created_at: string
  updated_at: string
}

export function generateSummaryApi(recordingId: number) {
  return request.post<ApiResponse<InterviewSummary>>('/api/v1/summaries/generate', undefined, {
    params: { recording_id: recordingId },
  })
}

export function getSummaryApi(recordingId: number) {
  return request.get<ApiResponse<InterviewSummary>>(`/api/v1/summaries/${recordingId}`)
}

export function updateSummaryApi(summaryId: number, payload: Partial<Pick<InterviewSummary, 'summary_overview'>>) {
  return request.put<ApiResponse<InterviewSummary>>(`/api/v1/summaries/${summaryId}`, payload)
}

export function regenerateSummaryApi(summaryId: number) {
  return request.post<ApiResponse<InterviewSummary>>(`/api/v1/summaries/${summaryId}/regenerate`)
}

