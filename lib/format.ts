import { formatInTimeZone } from 'date-fns-tz';

export const formatRupiah = (n: number) =>
  `Rp ${Math.round(n).toLocaleString('id-ID')},-`;

export const formatDate = (iso: string) =>
  formatInTimeZone(new Date(iso), 'Asia/Jakarta', 'dd/MM/yyyy');

export const formatDateTime = (iso: string) =>
  formatInTimeZone(new Date(iso), 'Asia/Jakarta', 'dd/MM/yyyy HH:mm');

export const formatPercent = (n: number) =>
  `${n.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;

// input uang: '9000000' -> '9.000.000'
export const maskRupiah = (v: string) => {
  const d = v.replace(/\D/g, '');
  return d ? Number(d).toLocaleString('id-ID') : '';
};
export const parseRupiah = (v: string) => Number(v.replace(/\D/g, '') || 0);
