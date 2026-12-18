export interface PuzzleImage {
  id: string;
  nameKey: string;
  emoji: string;
  src: string;
}

const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export const PUZZLE_IMAGES: PuzzleImage[] = [
  { id: 'rainbow', nameKey: 'rainbow', emoji: '🌈', src: `${base}/puzzles/rainbow.webp` },
  { id: 'space', nameKey: 'space', emoji: '🚀', src: `${base}/puzzles/space.webp` },
  { id: 'dino', nameKey: 'dino', emoji: '🦕', src: `${base}/puzzles/dino.webp` },
  { id: 'ocean', nameKey: 'ocean', emoji: '🐙', src: `${base}/puzzles/ocean.webp` },
  { id: 'forest', nameKey: 'forest', emoji: '🌲', src: `${base}/puzzles/forest.webp` },
  { id: 'bear', nameKey: 'bear', emoji: '🐻', src: `${base}/puzzles/bear.webp` },
  { id: 'car', nameKey: 'car', emoji: '🚗', src: `${base}/puzzles/car.webp` },
  { id: 'dollhouse', nameKey: 'dollhouse', emoji: '🏠', src: `${base}/puzzles/dollhouse.webp` },
  { id: 'kabutomushi', nameKey: 'kabutomushi', emoji: '🪲', src: `${base}/puzzles/kabutomushi.webp` },
  { id: 'kites', nameKey: 'kites', emoji: '🪁', src: `${base}/puzzles/kites.webp` },
  { id: 'mermaid', nameKey: 'mermaid', emoji: '🧜', src: `${base}/puzzles/mermaid.webp` },
  { id: 'playground', nameKey: 'playground', emoji: '🛝', src: `${base}/puzzles/playground.webp` },
  { id: 'plush', nameKey: 'plush', emoji: '🧸', src: `${base}/puzzles/plush.webp` },
  { id: 'princess', nameKey: 'princess', emoji: '👸', src: `${base}/puzzles/princess.webp` },
  { id: 'robots', nameKey: 'robots', emoji: '🤖', src: `${base}/puzzles/robots.webp` },
  { id: 'teaparty', nameKey: 'teaparty', emoji: '🫖', src: `${base}/puzzles/teaparty.webp` },
];
