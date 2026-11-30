/**
 * خلية CSV آمنة: بتمنع حقن المعادلات في Excel (قيمة بتبدأ بـ = + - @)
 * — أي حد يقدر يكتب اسم مستفيد زي =HYPERLINK(...) وهو بيحجز كضيف —
 * وبتعمل quoting صح حسب معيار CSV (علامة " بتتكرر)
 */
export function csvCell(value: unknown): string {
  const QUOTE = '"';
  if (value === null || value === undefined) return QUOTE + QUOTE;
  let s = String(value);
  // = + - @ Tab CR — أي حاجة Excel ممكن يفسرها كمعادلة، بنحط قبلها ' عشان تبقى نص
  const FORMULA_START = [61, 43, 45, 64, 9, 13];
  if (s.length && FORMULA_START.includes(s.charCodeAt(0))) s = "'" + s;
  return QUOTE + s.split(QUOTE).join(QUOTE + QUOTE) + QUOTE;
}

export function convertToCSV<T extends Record<string, any>>(data: T[]): string {
  if (data.length === 0) return '';
  const headers = Object.keys(data[0]);
  const csvRows = [
    headers.join(','),
    ...data.map(row => headers.map(header => csvCell(row[header])).join(','))
  ];
  return csvRows.join('\n');
}

export function exportToCSV<T extends Record<string, any>>(data: T[], filename: string): void {
  const csv = convertToCSV(data);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}