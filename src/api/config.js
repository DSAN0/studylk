const PROD_API_URL = 'https://studylk-backend.onrender.com/api'

function isLocalHostname(hostname = '') {
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '::1' ||
    hostname.endsWith('.local')
  )
}

function isLocalUrl(url = '') {
  return /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d+)?(\/|$)/i.test(url)
}

function resolveApiBaseUrl() {
  const envUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '')

  if (!envUrl) {
    return PROD_API_URL
  }

  // Safety guard: never allow a baked localhost/127.0.0.1 API URL in production browsers
  if (typeof window !== 'undefined' && isLocalUrl(envUrl) && !isLocalHostname(window.location.hostname)) {
    return PROD_API_URL
  }

  return envUrl
}

export const API_BASE_URL = resolveApiBaseUrl()
