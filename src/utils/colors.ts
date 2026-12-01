/**
 * Highlighter colours for processes. Each block is a pastel fill with a darker
 * edge in the same hue, and the label is always ink, so a process is identified
 * by its name first and its colour second.
 */
const HIGHLIGHTERS: { fill: string; edge: string }[] = [
  { fill: '#BFDDFF', edge: '#2F6FDE' }, // sky
  { fill: '#FFC9D6', edge: '#C2185B' }, // pink
  { fill: '#BDEFD3', edge: '#1A7F37' }, // mint
  { fill: '#FFE680', edge: '#9A6700' }, // yellow
  { fill: '#DCD0FF', edge: '#6E40C9' }, // lilac
  { fill: '#FFD3B0', edge: '#BC4C00' }, // peach
  { fill: '#B5ECEC', edge: '#0E7C7B' }, // aqua
  { fill: '#DDF2A6', edge: '#4D7C0F' }, // lime
  { fill: '#F7C6F0', edge: '#A21CAF' }, // orchid
  { fill: '#E8DCC4', edge: '#7A5C2E' }, // sand
];

export const PROCESS_INK = '#1F2328';

function pick(pid: number) {
  return HIGHLIGHTERS[(((pid - 1) % HIGHLIGHTERS.length) + HIGHLIGHTERS.length) % HIGHLIGHTERS.length];
}

export function getProcessColor(pid: number): string {
  return pick(pid).fill;
}

export function getProcessEdge(pid: number): string {
  return pick(pid).edge;
}
