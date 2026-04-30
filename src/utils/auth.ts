const TOKEN_KEY = 'hr_token'
const REMEMBER_KEY = 'hr_remember_username'
const USERNAME_KEY = 'hr_username'

export function getToken() {
  return localStorage.getItem(TOKEN_KEY) || ''
}

export function setToken(token: string) {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY)
}

export function setRememberUsername(remember: boolean, username: string) {
  localStorage.setItem(REMEMBER_KEY, remember ? '1' : '0')
  if (remember) localStorage.setItem(USERNAME_KEY, username)
  else localStorage.removeItem(USERNAME_KEY)
}

export function getRememberUsername() {
  const remember = localStorage.getItem(REMEMBER_KEY) === '1'
  const username = remember ? localStorage.getItem(USERNAME_KEY) || '' : ''
  return { remember, username }
}

