import { ACCESS_KEY, AUTH_STORAGE_KEY, AUTH_TTL_MS } from '../config.js'

/* 管理端登录（纯前端密钥门槛）：
   - 密钥固定为 config.js 的 ACCESS_KEY，系统内不可修改；
   - 登录成功把时间戳存 localStorage，7 天内免登录；
   - 这不是真正的安全防护，见 config.js 与 README 的说明。 */

// 旧版本允许在系统设置里改密钥并存 localStorage；现已取消，
// 旧覆盖值一律忽略并清掉。
const LEGACY_KEY_STORAGE = 'studio-material-vue:access-key'
function clearLegacyKey() {
  try {
    localStorage.removeItem(LEGACY_KEY_STORAGE)
  } catch {
    /* 忽略 */
  }
}

/** 会话是否有效（存在且未过期）。 */
export function isAuthenticated() {
  clearLegacyKey()
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY)
    if (!raw) return false
    const session = JSON.parse(raw)
    return (
      typeof session?.loginAt === 'number' &&
      Date.now() - session.loginAt < AUTH_TTL_MS
    )
  } catch {
    return false
  }
}

/** 用密钥登录：与固定密钥一致则写入会话并返回 true。 */
export function loginWithKey(key) {
  clearLegacyKey()
  if (String(key || '') !== ACCESS_KEY) return false
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ loginAt: Date.now() }))
  } catch {
    // 存不进去（隐私模式等）时本次会话内仍可进入，刷新后需重新登录
  }
  return true
}

/** 退出登录：清掉会话。 */
export function logout() {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY)
  } catch {
    /* 忽略 */
  }
}
