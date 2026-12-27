// 允许公开部署的静态资源白名单。新增实际使用资源时在此登记并填写用途。
export const PUBLIC_ASSET_MANIFEST = Object.freeze({
  'assets/images/essays/001-apple-zh.svg': '001 苹果的三种表征',
  'assets/images/essays/001-apple-en.svg': '001 苹果的三种表征（英文）',
  'assets/images/essays/001-decoding-zh.svg': '001 解码分析流程',
  'assets/images/essays/001-decoding-en.svg': '001 解码分析流程（英文）',
  'assets/favicon.svg': '网站图标（临时三圆 favicon）',
  'assets/favicon-32.png': '32px 网站图标',
  'assets/apple-touch-icon.png': 'Apple touch icon',
  'assets/images/portraits/shuai-hand-drawn-cutout.webp': '关于我页面正式手绘透明头像',
  'assets/images/sharing/og-cover.png': '中英文页面社交分享封面',
});

export const ALLOWED_PUBLIC_FILES = new Set(Object.keys(PUBLIC_ASSET_MANIFEST));
