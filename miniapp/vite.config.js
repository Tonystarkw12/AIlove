import { defineConfig } from 'vite';
import { createRequire } from 'module';

// @dcloudio/vite-plugin-uni 为纯 CJS 包，ESM 环境下用 createRequire 取 CJS 导出，
// 拿到真正的插件工厂函数 default。uni() 返回插件数组，用展开符展平注入。
const require = createRequire(import.meta.url);
const uniPkg = require('@dcloudio/vite-plugin-uni');
const uni = uniPkg.default || uniPkg;

export default defineConfig({
  plugins: [...uni()],
});
