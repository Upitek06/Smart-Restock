import { useEffect, useState } from 'react';
import { get } from '../api.js';
import '../assets/css/PublicBatchQrPage.css';

function dateLabel(value) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(`${value}T00:00:00Z`));
}

export default function PublicBatchQrPage({ token }) {
  const [batch, setBatch] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    if (!token) {
      setError('Kode QR tidak lengkap. Pindai ulang stiker batch.');
      setLoading(false);
      return undefined;
    }
    get(`/qr/${encodeURIComponent(token)}`)
      .then((result) => { if (active) setBatch(result); })
      .catch((requestError) => { if (active) setError(requestError.message || 'Data batch tidak dapat dimuat.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [token]);

  return <main className="public-batch-page">
    <header className="public-batch-brand"><span className="public-batch-mark">J</span><b>JalurStok</b><span>Verifikasi Batch</span></header>
    <section className="public-batch-card" aria-live="polite">
      {loading ? <div className="public-batch-state">Memuat informasi batch…</div>
        : error ? <div className="public-batch-state public-batch-error"><b>QR belum dapat diverifikasi</b><p>{error}</p></div>
          : <>
            <div className={`public-batch-status ${batch.expired ? 'expired' : 'fresh'}`}><i/>{batch.expired ? 'Sudah kedaluwarsa' : `${batch.days_left} hari tersisa`}</div>
            <p className="public-batch-kicker">INFORMASI PRODUK</p>
            <h1>{batch.product}</h1>
            <p className="public-batch-code">Batch {batch.batch_code}</p>
            <dl className="public-batch-dates"><div><dt>Tanggal produksi</dt><dd>{dateLabel(batch.produced_at)}</dd></div><div><dt>Baik sebelum</dt><dd>{dateLabel(batch.expired_at)}</dd></div></dl>
            <section className="public-batch-stores"><h2>Toko dengan stok batch ini</h2>
              {batch.stores?.length ? <ul>{batch.stores.map((store) => <li key={`${store.name}-${store.lat}-${store.lon}`}><span>{store.name}</span>{store.lat != null && store.lon != null && Number.isFinite(Number(store.lat)) && Number.isFinite(Number(store.lon)) && <a href={`https://maps.google.com/?q=${store.lat},${store.lon}`} target="_blank" rel="noreferrer">Lihat lokasi</a>}</li>)}</ul>
                : <p>Belum ada stok batch ini yang tercatat di toko.</p>}
            </section>
          </>}
    </section>
    <footer className="public-batch-footer">Data batch diperbarui dari catatan distribusi JalurStok.</footer>
  </main>;
}
