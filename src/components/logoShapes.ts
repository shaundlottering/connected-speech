// Shapes that can sit behind the two puzzle pieces. All drawn on the mark's 1140 x 1140 grid, centre 570.
// 'none' leaves the pieces on their own; the Logo component then crops to the pieces and closes the gap.
const P = '#9654C7';
// The logo's own shape, exactly as it appears in logo-mark-inlay.svg. Other shapes replace it.
export const BASE = `<rect fill="${P}" x="179.7" y="179.7" width="780.6" height="780.6" rx="120" transform="rotate(45 570 570)"/>`;
// The bubble's body runs from y 100 to 1040, so it is centred on the pieces (570); only the tail hangs below.
export const shapes: Record<string, { name: string; svg: string; scale?: number; dy?: number }> = {
  soft: { name: 'Soft diamond (the logo)', svg: BASE },
  diamond: { name: 'Diamond', svg: `<path fill="${P}" d="M570,18 L1122,570 L570,1122 L18,570 Z"/>` },
  none: { name: 'No shape', svg: '' },
  circle: { name: 'Circle', svg: `<circle fill="${P}" cx="570" cy="570" r="545"/>`, scale: 1.3 },
  square: { name: 'Rounded square', scale: 1.3, svg: `<rect fill="${P}" x="75" y="75" width="990" height="990" rx="230"/>` },
  hexagon: { name: 'Hexagon', scale: 1.3, svg: `<path fill="${P}" stroke="${P}" stroke-width="60" stroke-linejoin="round" d="M570,40 L1029,305 L1029,835 L570,1100 L111,835 L111,305 Z"/>` },
  bubble: { name: 'Speech bubble', scale: 1.3, svg: `<path fill="${P}" d="M270,100 H870 a200,200 0 0 1 200,200 V840 a200,200 0 0 1 -200,200 H470 L250,1130 L300,1040 H270 a200,200 0 0 1 -200,-200 V300 a200,200 0 0 1 200,-200 Z"/>` },
  heart: { name: 'Heart', scale: 1.1, dy: -40, svg: `<path fill="${P}" d="M570,1090 C250,860 40,650 40,400 C40,205 190,75 360,75 C460,75 530,125 570,195 C610,125 680,75 780,75 C950,75 1100,205 1100,400 C1100,650 890,860 570,1090 Z"/>` },
  puzzle: { name: 'Puzzle piece', svg: `<g fill="${P}"><rect x="190" y="190" width="760" height="760" rx="70"/><circle cx="570" cy="110" r="95"/><circle cx="570" cy="1030" r="95"/><circle cx="110" cy="570" r="95"/><circle cx="1030" cy="570" r="95"/><rect x="515" y="110" width="110" height="920"/><rect x="110" y="515" width="920" height="110"/></g>` },
  outline: { name: 'Outline diamond', svg: `<path fill="none" stroke="${P}" stroke-width="56" stroke-linejoin="round" d="M570,50 L1090,570 L570,1090 L50,570 Z"/>` },
};
export type Shape = keyof typeof shapes;
/** Swap the diamond for another shape. `scale` grows the pieces about the centre (570, 570) where a shape has room;
 *  `dy` moves them up or down to the shape's visual middle (the heart's is higher than 570). Same values as brand.py. */
export function markWith(mark: string, shape: string) {
  const sh = shapes[shape] ?? shapes.soft;
  if (!sh.scale) return mark.replace(BASE, sh.svg);
  const k = sh.scale;
  return mark
    .replace(BASE, `${sh.svg}<g transform="translate(570 ${570 + (sh.dy ?? 0)}) scale(${k}) translate(-570 -570)">`)
    .replace('</svg>', '</g></svg>');
}
