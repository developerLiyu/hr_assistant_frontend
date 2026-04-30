import request, { type ApiResponse } from '../utils/request'

export interface PositionItem {
  id: number
  position_name: string
  department: string
  job_description: string
  requirements: string
  salary_range?: string | null
  work_location?: string | null
  headcount: number
  status: number
  status_name?: string
  created_at: string
  updated_at: string
}

export interface Pagination {
  page: number
  page_size: number
  total: number
  total_pages: number
}

export interface PositionListData {
  list: PositionItem[]
  pagination: Pagination
}

export interface GetPositionListParams {
  keyword?: string
  department?: string
  status?: string | number
  page?: number
  page_size?: number
}

export function getPositionListApi(params: GetPositionListParams) {
  return request.get<ApiResponse<PositionListData>>('/api/v1/positions/list', { params })
}

export function getPositionDetailApi(id: number) {
  return request.get<ApiResponse<PositionItem>>(`/api/v1/positions/detail/${id}`)
}

export interface PositionCreatePayload {
  position_name: string
  department: string
  job_description: string
  requirements: string
  salary_range?: string
  work_location?: string
  headcount: number
  status?: number
}

export interface PositionUpdatePayload extends PositionCreatePayload {
  id: number
}

export function createPositionApi(payload: PositionCreatePayload) {
  return request.post<ApiResponse<PositionItem>>('/api/v1/positions/create', payload)
}

export function updatePositionApi(payload: PositionUpdatePayload) {
  return request.put<ApiResponse<PositionItem>>('/api/v1/positions/update', payload)
}

export function deletePositionApi(id: number) {
  return request.delete<ApiResponse<null>>(`/api/v1/positions/delete/${id}`)
}

export function updatePositionStatusApi(id: number, status: number) {
  return request.patch<ApiResponse<PositionItem>>(`/api/v1/positions/${id}/status`, undefined, {
    params: { status },
  })
}

