// Semua angka transfer dihitung di sini. AI hanya boleh memilih dari daftar ini.
import { selisihHari } from './dates.js';
import { dayaSerap, jarakJalanKm, jumlahTerancam } from './rules.js';
import { loadStores } from './status.js';

const MAKS_KM = 5;
export const ongkir = () => Number(process.env.ONGKIR_PER_TRIP) || 25_000;

/** Botol yang sedang menuju tiap toko: transfer (status tertentu) dan kiriman pabrik. */
export async function incoming(db, statuses) {
  const { rows } = await db.query(
    `SELECT store_id, sum(qty)::int AS qty FROM (
       SELECT to_store_id AS store_id, qty FROM redistributions WHERE status = ANY($1)
       UNION ALL
       SELECT store_id, qty FROM shipments WHERE status = 'SHIPPED'
     ) x GROUP BY store_id`,
    [statuses],
  );
  return new Map(rows.map((r) => [r.store_id, r.qty]));
}

export const canReceive = (store) => !store.closed && !store.equipmentIssue;

export const capacity = (store, incomingQty, expiredAt, today) =>
  dayaSerap({
    laju: store.result.laju,
    stok: store.result.stok,
    diJalan: incomingQty,
    sisaHari: selisihHari(today, expiredAt),
  });

const needsStock = (store) => ['MERAH_KRITIS', 'KUNING_MENIPIS'].includes(store.result.status);
const atRisk = (store, batch, today) =>
  jumlahTerancam({ batches: store.batches, batchId: batch.batch_id, laju: store.result.laju, hari: today });

export async function findCandidates(db, today) {
  const stores = await loadStores(db, today);
  const coming = await incoming(db, ['PROPOSED', 'APPROVED', 'SHIPPED']);
  const { rows: blocked } = await db.query(
    `SELECT from_store_id, to_store_id, batch_id, status FROM redistributions
     WHERE status IN ('PROPOSED', 'APPROVED', 'SHIPPED')
        OR (status IN ('REJECTED', 'CANCELLED') AND decided_by IS NOT NULL
            AND (decided_at AT TIME ZONE 'Asia/Jakarta')::date = $1::date)`,
    [today],
  );
  const running = (s, b) =>
    blocked.some((r) => r.from_store_id === s && r.batch_id === b && !['REJECTED', 'CANCELLED'].includes(r.status));
  const declined = (s, t, b) => blocked.some((r) => r.from_store_id === s && r.to_store_id === t && r.batch_id === b);

  const result = [];
  for (const from of stores.filter((s) => !s.closed)) {
    for (const batch of from.batches) {
      const risk = atRisk(from, batch, today);
      if (risk <= 0 || running(from.id, batch.batch_id)) continue;
      for (const to of stores) {
        if (to.id === from.id || !needsStock(to) || !canReceive(to)) continue;
        if (declined(from.id, to.id, batch.batch_id)) continue;
        const km = Math.round(jarakJalanKm(from, to) * 10) / 10;
        if (km > MAKS_KM) continue;
        const qty = Math.min(risk, capacity(to, coming.get(to.id) ?? 0, batch.expiredAt, today));
        const cost = ongkir();
        const saved = qty * from.product.unit_price_cost - cost;
        if (qty <= 0 || saved <= 0) continue;
        result.push({
          from_store_id: from.id, to_store_id: to.id, batch_id: batch.batch_id,
          qty, km, cost, hemat: saved,
        });
      }
    }
  }
  return result.sort((a, b) => b.hemat - a.hemat);
}

/** Batalkan usulan yang angkanya sudah tidak benar, supaya manajer tidak menyetujui data basi. */
export async function cancelStaleProposals(db, today) {
  const { rows: proposals } = await db.query(`SELECT * FROM redistributions WHERE status = 'PROPOSED'`);
  if (!proposals.length) return 0;
  const stores = new Map((await loadStores(db, today)).map((s) => [s.id, s]));
  const coming = await incoming(db, ['APPROVED', 'SHIPPED']);

  let cancelled = 0;
  for (const p of proposals) {
    const from = stores.get(p.from_store_id);
    const to = stores.get(p.to_store_id);
    const batch = from.batches.find((b) => b.batch_id === p.batch_id);
    const stillValid =
      batch && !from.closed && canReceive(to) && needsStock(to) &&
      atRisk(from, batch, today) >= p.qty &&
      capacity(to, coming.get(to.id) ?? 0, batch.expiredAt, today) >= p.qty;
    if (stillValid) continue;
    await db.query(`UPDATE redistributions SET status = 'CANCELLED', human_note = 'otomatis' WHERE id = $1`, [p.id]);
    cancelled++;
  }
  return cancelled;
}
