/* 管理端配置 —— 登录密钥固定写在这里，系统里不可修改。
 *
 * 注意：这是纯前端项目，密钥校验只是一道门槛，不是真正的安全防护：
 * 任何人都能从构建后的 JS 里读到这个密钥。真正保护数据需要后端鉴权。
 */
export const ACCESS_KEY = 'studio2026'

/** 登录会话在 localStorage 里的键名与有效期（7 天）。 */
export const AUTH_STORAGE_KEY = 'studio-material-vue:auth'
export const AUTH_TTL_MS = 7 * 24 * 60 * 60 * 1000

/** 官网地址（顶栏「返回官网」）。 */
export const OFFICIAL_SITE_URL = 'https://studio.jevious.top/'
