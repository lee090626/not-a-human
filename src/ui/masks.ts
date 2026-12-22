/** 참가자 여섯의 얼굴. SVG 아바타와 공유 카드(canvas)가 같은 도형을 쓴다. 좌표계는 36×36. */
export interface Mask {
  bg: string;
  eyes: string;
  mouth: string;
}

export const MASK_INK = '#1a2233';

const dot = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
const box = (x: number, y: number, w: number, h: number) => `M${x} ${y}h${w}v${h}h${-w}Z`;

const MASKS: Mask[] = [
  { bg: '#f3c44f', eyes: dot(12, 15, 2.6) + dot(24, 15, 2.6), mouth: box(11, 24, 14, 2.4) },
  { bg: '#8db6f2', eyes: box(9, 12, 7, 6) + box(20, 12, 7, 6), mouth: box(12, 23, 2.4, 5) + box(16.8, 23, 2.4, 5) + box(21.6, 23, 2.4, 5) },
  { bg: '#f1906f', eyes: dot(18, 15, 5), mouth: box(14, 25, 8, 2.4) },
  { bg: '#7fcba6', eyes: box(8, 14, 8, 2.8) + box(20, 14, 8, 2.8), mouth: dot(18, 25, 2.8) },
  { bg: '#bda5ea', eyes: dot(10, 15, 2.2) + dot(18, 15, 2.2) + dot(26, 15, 2.2), mouth: box(9, 24, 18, 2.4) },
  { bg: '#b4bfcd', eyes: box(10, 10, 3.4, 10) + box(22.6, 10, 3.4, 10), mouth: box(12, 24, 12, 4) },
];

export const maskOf = (id: number) => MASKS[id % MASKS.length];
