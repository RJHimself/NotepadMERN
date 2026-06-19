export const NOTE_COLORS: { name: string; bg: string; chip: string }[] = [
  { name: 'Default', bg: '#ffffff', chip: 'bg-white border-gray-200' },
  { name: 'Red', bg: '#fecaca', chip: 'bg-red-200' },
  { name: 'Orange', bg: '#fed7aa', chip: 'bg-orange-200' },
  { name: 'Yellow', bg: '#fde68a', chip: 'bg-yellow-200' },
  { name: 'Green', bg: '#bbf7d0', chip: 'bg-green-200' },
  { name: 'Teal', bg: '#99f6e4', chip: 'bg-teal-200' },
  { name: 'Blue', bg: '#bfdbfe', chip: 'bg-blue-200' },
  { name: 'Purple', bg: '#ddd6fe', chip: 'bg-violet-200' },
  { name: 'Pink', bg: '#fbcfe8', chip: 'bg-pink-200' },
  { name: 'Gray', bg: '#e5e7eb', chip: 'bg-gray-200' },
];

export function textColorFor(_bg: string): string {
  return '#1f2937';
}
