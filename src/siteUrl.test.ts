import { expect, it } from 'vitest';
import { siteUrl } from './siteUrl';

it('어느 주소에서 열었든 언어에 맞는 공유 주소를 준다', () => {
  const root = 'https://example.com/not-a-human/';
  for (const page of [root, `${root}index.html`, `${root}?a=1#b`, `${root}ko/`, `${root}ko/index.html?x=/y/`]) {
    expect(siteUrl('en', page), page).toBe(root);
    expect(siteUrl('ko', page), page).toBe(`${root}ko/`);
  }
});
