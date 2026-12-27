// Membuat usulan transfer. Jalan di belakang layar setelah stok berubah.
import { lockStores, tx } from '../db/tx.js';
import { cancelStaleProposals, findCandidates } from './candidates.js';
import { hariIni } from './dates.js';

const lockAll = async (db) =>
  lockStores(db, ...(await db.query('SELECT id FROM stores')).rows.map((r) => r.id));
const keyOf = (c) => `${c.from_store_id}:${c.batch_id}`;

/** pick(options) memilih satu kandidat. Tanpa AI: ambil yang hematnya terbesar. */
export const rulePick = async (options) => ({
  candidate_id: options[0].candidate_id,
  reason: 'Pindahkan {qty} botol ({km} km) sebelum kedaluwarsa, hemat {hemat}.',
  needs_human_check: false,
  used_fallback: true,
  tool_calls: [],
});

export function createAgent({ pick = rulePick, onChange = () => {} } = {}) {
  async function propose(chosen, decision, trigger) {
    return tx(async (db) => {
      await lockStores(db, chosen.from_store_id, chosen.to_store_id);
      // Stok bisa berubah selama AI berpikir, jadi angkanya dihitung ulang.
      const fresh = (await findCandidates(db, hariIni())).find(
        (c) => keyOf(c) === keyOf(chosen) && c.to_store_id === chosen.to_store_id,
      );
      if (!fresh) return false;
      const { rows: [row] } = await db.query(
        `INSERT INTO redistributions
           (from_store_id, to_store_id, batch_id, qty, road_km, cost, saved_value, ai_reason, needs_human_check)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         ON CONFLICT DO NOTHING RETURNING id`,
        [fresh.from_store_id, fresh.to_store_id, fresh.batch_id, fresh.qty, fresh.km, fresh.cost, fresh.hemat,
          decision.reason, decision.needs_human_check],
      );
      if (!row) return false;
      await db.query(
        `INSERT INTO agent_actions_log
           (trigger_event, redistribution_id, tool_calls_json, reasoning, proposed_payload, used_fallback)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [trigger, row.id, JSON.stringify(decision.tool_calls), decision.reason, fresh, decision.used_fallback],
      );
      return true;
    });
  }

  async function run(trigger) {
    let changes = await tx(async (db) => {
      await lockAll(db);
      return cancelStaleProposals(db, hariIni());
    });
    const handled = new Set(); // satu pilihan per (toko asal, batch) per putaran
    for (;;) {
      const candidates = await tx(async (db) => {
        await lockAll(db);
        return findCandidates(db, hariIni());
      });
      const next = candidates.find((c) => !handled.has(keyOf(c)));
      if (!next) break;
      handled.add(keyOf(next));
      const options = candidates
        .filter((c) => keyOf(c) === keyOf(next))
        .map((c, i) => ({ ...c, candidate_id: `C-${String(i + 1).padStart(2, '0')}` }));
      const decision = await pick(options); // di luar transaksi: AI boleh lambat
      const chosen = options.find((c) => c.candidate_id === decision.candidate_id);
      if (await propose(chosen, decision, trigger)) changes++;
    }
    if (changes) onChange();
  }

  // Satu putaran berjalan pada satu waktu. Permintaan yang menumpuk digabung.
  let running = Promise.resolve();
  let pending = null;
  return {
    schedule(trigger) {
      if (!pending) {
        pending = running
          .then(() => {
            pending = null;
            return run(trigger);
          })
          .catch((e) => console.error('Agent gagal:', e));
        running = pending;
      }
      return pending;
    },
    idle: () => running,
  };
}
