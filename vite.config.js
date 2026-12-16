import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// base 用相对路径：部署到任意子目录（GitHub Pages 项目页、官网子路径、本地文件）都能打开，
// 官网只需要放一个链接跳过来，不依赖域名根目录。
export default defineConfig({
  base: './',
  plugins: [vue()],
})
