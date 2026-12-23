/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  // 상대 경로로 빌드해서 GitHub Pages 하위 경로(/repo-name/)나 어떤 정적 호스트에도 그대로 올릴 수 있게 한다.
  base: './',
  plugins: [
    react(),
    tailwindcss(),
    {
      // SNS 미리보기 이미지는 절대 URL이어야 한다. 배포 시 SITE_URL(끝에 /)을 넣으면 채워진다.
      name: 'site-url',
      transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', process.env.SITE_URL ?? './'),
    },
  ],
  worker: { format: 'es' },
  // 작은 글꼴 조각이 CSS 안에 박히면 안 쓰는 글자까지 모두 받게 된다.
  build: {
    // ko/는 링크 미리보기가 한국어로 뜨는 같은 게임이다.
    rolldownOptions: { input: ['index.html', 'ko/index.html'] },
    assetsInlineLimit: (file) => (file.endsWith('.woff2') || file.endsWith('.woff') ? false : undefined),
  },
  test: { environment: 'node' },
});
