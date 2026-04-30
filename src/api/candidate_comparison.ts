import request, { type ApiResponse } from '../utils/request'

export interface CandidateComparisonRequest {
  position_id: number
  resume_ids: number[]
}

export interface CandidateComparisonDetail {
  id: number
  position: { id: number; name: string }
  candidates: any[]
}

export function createComparisonApi(payload: CandidateComparisonRequest) {
  return request.post<ApiResponse<CandidateComparisonDetail>>('/api/v1/comparison/create', payload)
}

export function analyzeComparisonApi(id: number) {
  return request.post<ApiResponse<unknown>>(`/api/v1/comparison/${id}/analyze`)
}

export function getComparisonDetailApi(id: number) {
  return request.get<ApiResponse<any>>(`/api/v1/comparison/${id}`)
}

export interface ComparisonHistoryItem {
  id: number
  position_id: number
  resume_ids: number[]
  comparison_summary?: string | null
  created_at: string
}

export interface ComparisonHistoryResponse {
  page_info: { page: number; page_size: number; total: number; total_pages: number }
  list: ComparisonHistoryItem[]
}

export function getComparisonHistoryListApi(params: { position_id: number; page: number; page_size: number }) {
  return request.get<ApiResponse<ComparisonHistoryResponse>>('/api/v1/comparison/history/list', { params })
}

/** 导出PDF：优先按二进制下载（后端若返回JSON会在页面端兜底处理） */
export function exportComparisonPdfApi(id: number) {
  return request.get(`/api/v1/comparison/${id}/export`, {
    responseType: 'blob',
    skipBizErrorHandler: true,
  } as any)
}
