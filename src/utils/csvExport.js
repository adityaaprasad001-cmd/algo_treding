function escapeCsvField(value) {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function generateCsvContent(headers, rows) {
  const headerLine = headers.map((h) => escapeCsvField(h.label)).join(',');
  const dataLines = rows.map((row) =>
    headers.map((h) => escapeCsvField(row[h.key])).join(',')
  );
  return [headerLine, ...dataLines].join('\r\n');
}

export function downloadCsvFile(filename, headers, rows) {
  const csv = generateCsvContent(headers, rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
