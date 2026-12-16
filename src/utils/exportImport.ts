import * as XLSX from 'xlsx';
import type { DrawHistoryItem, Participant } from '../types';

/**
 * Parse an uploaded CSV or Excel file (.csv, .xlsx, .xls) into a list of Participants.
 * Recognizes columns like "name", "nama", "peserta", "participant", and optional "department", "meja", "table", "divisi", "keterangan".
 */
export async function importParticipantsFromFile(file: File): Promise<Participant[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];

  const worksheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, { defval: '' });

  const results: Participant[] = [];
  const seenNames = new Set<string>();

  rows.forEach((row, index) => {
    const entries = Object.entries(row);
    if (entries.length === 0) return;

    let name = '';
    let department = '';

    for (const [rawKey, rawVal] of entries) {
      const key = rawKey.trim().toLowerCase();
      const val = String(rawVal ?? '').trim();
      if (!val) continue;

      if (
        !name &&
        (key.includes('name') ||
          key.includes('nama') ||
          key.includes('peserta') ||
          key.includes('participant') ||
          key.includes('guest') ||
          key.includes('tamu'))
      ) {
        name = val;
      } else if (
        !department &&
        (key.includes('dept') ||
          key.includes('department') ||
          key.includes('meja') ||
          key.includes('table') ||
          key.includes('divisi') ||
          key.includes('ket') ||
          key.includes('note') ||
          key.includes('vip'))
      ) {
        department = val;
      }
    }

    // Fallback: if header wasn't recognized, take first non-empty column as name
    if (!name) {
      const firstNonEmpty = entries.find(([, v]) => String(v ?? '').trim() !== '');
      if (firstNonEmpty) {
        name = String(firstNonEmpty[1]).trim();
      }
      if (entries.length > 1 && !department) {
        const secondVal = String(entries[1][1] ?? '').trim();
        if (secondVal && secondVal !== name) {
          department = secondVal;
        }
      }
    }

    if (name && !seenNames.has(name.toLowerCase())) {
      seenNames.add(name.toLowerCase());
      results.push({
        id: `p-imp-${Date.now()}-${index}`,
        name,
        department: department || undefined,
        hasWon: false,
      });
    }
  });

  return results;
}

export function exportHistoryToExcel(history: DrawHistoryItem[], eventYear: string): void {
  const rows = history.map((item, idx) => ({
    No: idx + 1,
    'Waktu Undian': new Date(item.timestamp).toLocaleString('id-ID'),
    'Nomor Kotak': `Box #${item.boxNumber}`,
    'Nama Hadiah': item.prizeName,
    'Nama Pemenang': item.winnerName || '-',
    'Mode Undian': item.drawMode === 'participant' ? 'Participant Draw' : 'Prize Draw',
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Hasil Undian');
  XLSX.writeFile(workbook, `Lucky-Box-History-${eventYear}.xlsx`);
}

export function exportHistoryToCSV(history: DrawHistoryItem[], eventYear: string): void {
  const rows = history.map((item, idx) => ({
    No: idx + 1,
    'Waktu Undian': new Date(item.timestamp).toLocaleString('id-ID'),
    'Nomor Kotak': `Box #${item.boxNumber}`,
    'Nama Hadiah': item.prizeName,
    'Nama Pemenang': item.winnerName || '-',
    'Mode Undian': item.drawMode === 'participant' ? 'Participant Draw' : 'Prize Draw',
  }));

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Lucky-Box-History-${eventYear}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
