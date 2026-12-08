export function addThousandDots(intDigits) {
  return String(intDigits).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatAngka(value, decimals = 0) {
  const num = Number(value);
  if (!Number.isFinite(num)) return '0';
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  const fixed = abs.toFixed(decimals);
  const [intPart, decPart] = fixed.split('.');
  const formattedInt = addThousandDots(intPart);
  if (decimals > 0 && decPart !== undefined) {
    return `${sign}${formattedInt},${decPart}`;
  }
  return `${sign}${formattedInt}`;
}

export function formatRupiah(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 'Rp 0';
  const sign = num < 0 ? '-' : '';
  const abs = Math.round(Math.abs(num));
  const formattedInt = addThousandDots(String(abs));
  return `${sign}Rp ${formattedInt}`;
}

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

export function formatTanggalLengkap(isoDate) {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const y = Number(parts[0]);
  const m = Number(parts[1]) - 1;
  const d = Number(parts[2]);
  const dateObj = new Date(y, m, d);
  if (isNaN(dateObj.getTime())) return isoDate;
  const dayName = HARI[dateObj.getDay()];
  const dayNum = String(d).padStart(2, '0');
  return `${dayName}, ${dayNum} ${BULAN[m]} ${y}`;
}

export function formatBulanLabel(ym) {
  if (!ym || ym === 'ALL') return 'Semua Periode';
  const [y, m] = ym.split('-');
  const idx = Number(m) - 1;
  if (idx < 0 || idx > 11) return ym;
  return `${BULAN[idx]} ${y}`;
}

export function getTodayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthYM() {
  return getTodayISO().slice(0, 7);
}

export function getWeekRangeLabel(isoDate) {
  if (!isoDate) return '-';
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay(); // 0=Minggu
  const start = new Date(dt);
  start.setDate(dt.getDate() - day);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  const fmt = (obj) => `${String(obj.getDate()).padStart(2, '0')}/${String(obj.getMonth() + 1).padStart(2, '0')}`;
  return `${fmt(start)} - ${fmt(end)}`;
}
