const PROCESS_COLORS = [
  '#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6',
  '#EC4899', '#06B6D4', '#F97316', '#14B8A6', '#6366F1',
  '#D946EF', '#0EA5E9', '#84CC16', '#E11D48', '#7C3AED',
  '#059669', '#DC2626', '#2563EB', '#CA8A04', '#9333EA',
];

export function getProcessColor(pid: number): string {
  return PROCESS_COLORS[(pid - 1) % PROCESS_COLORS.length];
}

export function getProcessColorWithOpacity(pid: number, opacity: number): string {
  const hex = PROCESS_COLORS[(pid - 1) % PROCESS_COLORS.length];
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}
