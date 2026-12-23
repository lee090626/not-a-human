import type { Lang } from './i18n';

/** 공유할 주소. 링크 미리보기는 HTML에 적힌 언어로 뜨므로 한국어는 /ko/ 주소를 준다. */
export function siteUrl(lang: Lang, href = location.href): string {
  const root = new URL('.', href).href.replace(/\/ko\/$/, '/');
  return lang === 'ko' ? `${root}ko/` : root;
}
