import request, { type ApiResponse } from '../utils/request'

export interface LoginRequest {
  username: string
  password: string
}

export interface SysUser {
  id: number
  username: string
  nickname?: string
  email?: string
  phone?: string
  is_active?: boolean
}

export interface LoginData {
  token: string
  user_info: SysUser
}

export async function loginApi(payload: LoginRequest) {
  return request.post<ApiResponse<LoginData>>('/api/v1/system/login', payload)
}

export async function logoutApi() {
  return request.get<ApiResponse<null>>('/api/v1/system/logout')
}

