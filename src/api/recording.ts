import request, { type ApiResponse } from '../utils/request'

export interface RecordingListItem {
  id: number
  resume_id: number
  position_id?: number | null
  file_name: string
  file_type: string
  duration?: number | null
  transcript_status: number
  interviewer?: string | null
  interview_date?: string | null
  created_at: string
  // 后端当前列表 schema 未包含 file_size；若后续补充，这里可自动展示
  file_size?: number | null
}

export interface RecordingPagination {
  page: number
  page_size: number
  total: number
  total_pages: number
}

export interface RecordingListResponseRaw {
  list: RecordingListItem[]
  pagination: RecordingPagination
}

export interface GetRecordingListParams {
  resume_id?: string
  transcript_status?: string
  page: number
  page_size: number
}

export function getRecordingListApi(params: GetRecordingListParams) {
  return request.get<RecordingListResponseRaw>('/api/v1/recordings/', { params })
}

export interface RecordingDetail {
  id: number
  resume_id: number
  position_id?: number | null
  file_name: string
  file_path: string
  file_type: string
  file_size: number
  duration?: number | null
  transcript?: string | null
  transcript_status: number
  transcript_error?: string | null
  interviewer?: string | null
  interview_date?: string | null
  created_at: string
  updated_at: string
}

export function getRecordingDetailApi(id: number) {
  return request.get<ApiResponse<RecordingDetail>>(`/api/v1/recordings/${id}`)
}

export interface UploadRecordingPayload {
  file: File
  resume_id: number
  position_id?: number | null
  interview_date?: string | null
  interviewer?: string | null
}

export function uploadRecordingApi(payload: UploadRecordingPayload) {
  const fd = new FormData()
  fd.append('file', payload.file)
  fd.append('resume_id', String(payload.resume_id))
  if (payload.position_id != null) fd.append('position_id', String(payload.position_id))
  if (payload.interview_date) fd.append('interview_date', payload.interview_date)
  if (payload.interviewer) fd.append('interviewer', payload.interviewer)
  return request.post<ApiResponse<unknown>>('/api/v1/recordings/upload', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

export function startTranscribeApi(id: number) {
  return request.post<ApiResponse<unknown>>(`/api/v1/recordings/${id}/transcribe`)
}

export function getTranscriptApi(id: number) {
  return request.get<ApiResponse<{ id: number; transcript_status: number; transcript?: string | null }>>(
    `/api/v1/recordings/${id}/transcript`,
  )
}

export function updateTranscriptApi(id: number, transcript: string) {
  const fd = new FormData()
  fd.append('transcript', transcript)
  return request.put<ApiResponse<unknown>>(`/api/v1/recordings/${id}/transcript`, fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
}

export function deleteRecordingApi(id: number) {
  return request.delete<ApiResponse<unknown>>(`/api/v1/recordings/${id}`)
}

