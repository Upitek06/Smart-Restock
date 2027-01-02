import { useEffect, useState } from 'react';
import { get } from '../api.js';

export default function PublicQrPage({ token }) {
  const [info, setInfo] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    get(`/qr/${encodeURIComponent(token)}`).then(data => { if (active) setInfo(data); })
      .catch(requestError => { if (active) setError(requestError.message || 'QR tidak dapat dibaca.'); });
    return () => { active = false; };
  }, [token]);
  return <main className="public-qr-page">
    <section className="public-qr-card">
      <span className="public-qr-brand">SegarTrack · Informasi Produk</span>
      {!info && !error && <p>Memuat informasi produk…</p>}
      {error && <p role="alert">{error}</p>}
      {info && <>
        <h1>{info.product}</h1>
        <p>Batch {info.batch_code}</p>
        <dl><div><dt>Diproduksi</dt><dd>{new Date(`${info.produced_at}T12:00:00`).toLocaleDateString('id-ID')}</dd></div><div><dt>Baik sebelum</dt><dd>{new Date(`${info.expired_at}T12:00:00`).toLocaleDateString('id-ID')}</dd></div><div><dt>Status</dt><dd>{info.expired ? 'Kedaluwarsa' : info.days_left <= 1 ? 'Segera dikonsumsi' : 'Masih dalam masa simpan'}</dd></div></dl>
        <h2>Tersedia di toko</h2>
        {info.stores.length ? <ul>{info.stores.map(store=><li key={store.name}>{store.name}</li>)}</ul> : <p>Belum ada toko yang mencatat stok batch ini.</p>}
      </>}
    </section>
  </main>;
}
