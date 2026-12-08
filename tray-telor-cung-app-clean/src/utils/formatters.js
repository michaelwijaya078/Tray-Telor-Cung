export const BULAN_ID = [
  'JANUARI', 'FEBRUARI', 'MARET', 'APRIL', 'MEI', 'JUNI',
  'JULI', 'AGUSTUS', 'SEPTEMBER', 'OKTOBER', 'NOVEMBER', 'DESEMBER',
];

export const BULAN_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des',
];

const HARI_ID = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export function formatNum(val, decimals = 0) {
  const n = Number(val) || 0;
  return n.toLocaleString('id-ID', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatRp(val) {
  const n = Math.round(Number(val) || 0);
  const abs = Math.abs(n).toLocaleString('id-ID');
  return n < 0 ? `-Rp ${abs}` : `Rp ${abs}`;
}

export function parseDigits(val) {
  const clean = String(val ?? '').replace(/[^0-9]/g, '');
  return clean === '' ? 0 : Number(clean);
}

export function formatDotInput(val) {
  const clean = String(val ?? '').replace(/[^0-9]/g, '');
  if (clean === '') return '';
  return Number(clean).toLocaleString('id-ID');
}

export function todayISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateShort(iso) {
  if (!iso) return '-';
  const [y, m, d] = String(iso).split('-').map(Number);
  if (!y || !m || !d) return iso;
  const dt = new Date(y, m - 1, d);
  return `${HARI_ID[dt.getDay()]}, ${d} ${BULAN_SHORT[m - 1]} ${y}`;
}

export function formatPeriodeLabel(monthKey) {
  const [y, m] = String(monthKey || '2026-12').split('-').map(Number);
  return `${BULAN_ID[(m || 1) - 1]} ${y}`;
}

export function getNextMonthKey(monthKey) {
  const [y, m] = String(monthKey || '2026-12').split('-').map(Number);
  if (m >= 12) return `${y + 1}-01`;
  return `${y}-${String(m + 1).padStart(2, '0')}`;
}
