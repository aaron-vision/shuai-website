import { defineConfig } from 'astro/config';

// 部署在 GitHub Pages 项目路径 /shuai-website/ 下；以后绑定独立域名时可通过 BASE_PATH=/ 覆盖。
const base = process.env.BASE_PATH || '/shuai-website/';

export default defineConfig({
  site: 'https://aaron-vision.github.io',
  base,
  output: 'static',
  build: { format: 'file' },
  devToolbar: { enabled: false },
});
