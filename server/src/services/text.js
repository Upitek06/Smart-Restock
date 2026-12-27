export const rupiah = (n) => `${n < 0 ? '-' : ''}Rp${Math.abs(n).toLocaleString('id-ID')}`;

/** AI hanya menulis placeholder; angkanya diisi server dari data terbaru. */
export function fillReason(template, { qty, saved_value, road_km }) {
  return (template ?? '')
    .replaceAll('{qty}', String(qty))
    .replaceAll('{hemat}', rupiah(saved_value))
    .replaceAll('{km}', road_km.toLocaleString('id-ID'));
}
