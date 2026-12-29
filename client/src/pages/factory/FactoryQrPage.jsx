import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { get, post } from '../../api.js';
import FactoryMobileNav from '../../components/FactoryMobileNav.jsx';
import '../../assets/css/FactoryQrPage.css';

function localDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}
function plusDays(value, days) {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
function newBatchCode() {
  const now = new Date();
  const stamp = `${String(now.getFullYear()).slice(-2)}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `BCH-${stamp}-${suffix}`;
}
function displayDate(value) {
  return value ? new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value}T00:00:00Z`)) : '—';
}

function Icon({ name, size = 14 }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    qr: <><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM19 14h2v2h-2zM19 19h2v2h-2zM17 19v2"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    history: <><path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5m4-1v5l3 2"/></>,
    print: <><path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v7H6z"/></>,
    sync: <><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2"/></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

export default function FactoryQrPage({ onNavigate, onLogout, user }) {
  const [products, setProducts] = useState([]);
  const [batches, setBatches] = useState([]);
  const [productId, setProductId] = useState('');
  const [batchCode, setBatchCode] = useState(newBatchCode);
  const [amount, setAmount] = useState(300);
  const [producedAt, setProducedAt] = useState(localDate());
  const [expiredAt, setExpiredAt] = useState('');
  const [published, setPublished] = useState(null);
  const [qrImage, setQrImage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);
  const product = products.find((item) => String(item.id) === String(productId));

  useEffect(() => {
    let active = true;
    Promise.all([get('/products'), get('/batches')]).then(([productResult, batchResult]) => {
      if (!active) return;
      const nextProducts = productResult.products || [];
      setProducts(nextProducts);
      setBatches(batchResult.batches || []);
      setProductId((current) => current || (nextProducts[0] ? String(nextProducts[0].id) : ''));
      setError('');
    }).catch((requestError) => { if (active) setError(requestError.message || 'Data batch gagal dimuat.'); });
    return () => { active = false; };
  }, [revision]);

  useEffect(() => {
    if (!product || !producedAt) return;
    if (!expiredAt) setExpiredAt(plusDays(producedAt, product.shelf_life_days || 1));
  }, [product, producedAt, expiredAt]);

  useEffect(() => {
    let active = true;
    if (!published?.qr_token) { setQrImage(''); return undefined; }
    const value = `${window.location.origin}/scan?token=${encodeURIComponent(published.qr_token)}`;
    QRCode.toDataURL(value, { width: 512, margin: 1, errorCorrectionLevel: 'M' })
      .then((image) => { if (active) setQrImage(image); })
      .catch(() => { if (active) setError('QR batch tidak dapat dibuat.'); });
    return () => { active = false; };
  }, [published]);

  const valid = Boolean(productId && batchCode.trim() && Number.isInteger(Number(amount)) && Number(amount) > 0 && Number(amount) <= 1_000_000 && producedAt && expiredAt > producedAt && producedAt <= localDate() && expiredAt >= localDate());
  const expireLabel = displayDate(expiredAt);

  async function publishBatch() {
    if (!valid || busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await post('/batches', {
        batch_code: batchCode.trim(), product_id: Number(productId), produced_at: producedAt,
        expired_at: expiredAt, total_qty: Number(amount),
      });
      const created = { ...result, product_id: Number(productId), product_name: product?.name, total_qty: Number(amount), produced_at: producedAt, expired_at: expiredAt };
      setPublished(created);
      setBatches((current) => [created, ...current.filter((batch) => batch.id !== created.id)]);
      setNotice(`Batch ${created.batch_code} tersimpan dan QR siap dicetak.`);
    } catch (requestError) { setError(requestError.message || 'Batch gagal disimpan.'); }
    finally { setBusy(false); }
  }

  function loadBatch(batch) {
    setBatchCode(batch.batch_code);
    setProductId(String(batch.product_id));
    setAmount(Number(batch.total_qty));
    setProducedAt(batch.produced_at);
    setExpiredAt(batch.expired_at);
    setPublished(batch);
    setError('');
  }

  function resetForm() {
    setBatchCode(newBatchCode());
    setProductId(products[0] ? String(products[0].id) : '');
    setAmount(300);
    const today = localDate();
    setProducedAt(today);
    setExpiredAt(products[0] ? plusDays(today, products[0].shelf_life_days || 1) : '');
    setPublished(null);
    setError('');
    setNotice('');
  }

  return <main className="factory-app qr-app">
    <header className="dash-topbar qr-topbar"><a className="dash-brand" href="/factory" onClick={(event) => { event.preventDefault(); onNavigate('/factory'); }} aria-label="JalurStok"><span className="dash-brand-mark"><Icon name="grid" size={14}/></span><span>JalurStok</span><span className="role-tag">Pabrik</span></a><nav className="dash-nav" aria-label="Navigasi utama">{[['Ringkasan','/factory'],['Peta Toko','/factory/map'],['Buat Batch & QR','/factory/batches'],['Jadwal Kirim','/factory/schedule'],['Riwayat','/factory/history'],['Feedback','/factory/feedback']].map(([label,path])=><button key={path} className={path==='/factory/batches'?'dash-nav-item selected':'dash-nav-item'} onClick={()=>onNavigate(path)}>{label}</button>)}</nav><div className="dash-actions"><button className="circle-action notification-action" aria-label="Buka laporan penerima" onClick={() => onNavigate('/factory/receipts')}><Icon name="bell" size={14}/></button><button className="avatar" aria-label="Keluar" onClick={onLogout}>{(user?.full_name || user?.email || 'P').trim()[0]?.toUpperCase()}</button></div></header>
    <section className="qr-heading"><div><h1>Buat Batch &amp; Stiker QR</h1><p>Setiap batch memiliki QR valid untuk melihat identitas produk dan tanggal kedaluwarsa.</p></div><div className="qr-heading-actions"><span className="qr-location-button"><Icon name="pin" size={12}/> QR diterbitkan per batch</span><button className="qr-location-button" onClick={() => onNavigate('/factory/map')}><Icon name="grid" size={12}/> Lihat Kebutuhan Toko</button></div></section>
    {error && <p className="qr-page-error" role="alert">{error}</p>}
    {notice && <p className="qr-page-notice" role="status">{notice}</p>}
    <section className="qr-content-grid">
      <div className="qr-left-column">
        <article className="qr-panel batch-form-panel"><div className="qr-panel-heading"><span className="qr-panel-icon"><Icon name="qr" size={14}/></span><div><h2>Detail Batch Produksi</h2><p>QR ini mengidentifikasi satu batch; jumlah dus disimpan sebagai kuantitas batch.</p></div><span className="ready-indicator"><i/> {published ? 'Tersimpan' : 'Draft'}</span></div>
          <div className="batch-form-grid">
            <label className="qr-field"><span>Nama Produk</span><select value={productId} onChange={(event) => { const next = products.find((item) => String(item.id) === event.target.value); setProductId(event.target.value); setExpiredAt(next && producedAt ? plusDays(producedAt, next.shelf_life_days || 1) : ''); }} disabled={!products.length || Boolean(published)}><option value="">{products.length ? 'Pilih produk' : 'Produk belum tersedia'}</option>{products.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <label className="qr-field"><span>Kode Batch</span><div className="code-input"><input value={batchCode} maxLength={40} readOnly={Boolean(published)} onChange={(event) => setBatchCode(event.target.value.toUpperCase())}/><button type="button" aria-label="Buat kode batch baru" disabled={Boolean(published)} onClick={() => setBatchCode(newBatchCode())}><Icon name="sync" size={12}/></button></div></label>
            <label className="qr-field"><span>Tanggal Produksi</span><input type="date" value={producedAt} max={localDate()} disabled={Boolean(published)} onChange={(event) => { setProducedAt(event.target.value); setExpiredAt(product && event.target.value ? plusDays(event.target.value, product.shelf_life_days || 1) : ''); }}/></label>
            <label className="qr-field"><span>Baik Sebelum (Kedaluwarsa)</span><input type="date" min={producedAt} value={expiredAt} disabled={Boolean(published)} onChange={(event) => setExpiredAt(event.target.value)}/></label>
            <div className="qr-field amount-field"><label htmlFor="batch-amount">Jumlah Unit</label><div className="amount-input"><input id="batch-amount" type="number" min="1" max="1000000" step="1" value={amount} disabled={Boolean(published)} onChange={(event) => setAmount(event.target.value === '' ? '' : Number(event.target.value))}/><span>Unit</span></div><div className="amount-presets"><span>Cepat:</span>{[150, 300, 500].map((value) => <button type="button" key={value} disabled={Boolean(published)} className={amount === value ? 'chosen' : ''} onClick={() => setAmount(value)}>{value} Unit</button>)}</div></div>
            <div className="qr-field route-field qr-route-note"><span>Rute Pengiriman</span><p>Dipilih saat kiriman dibuat di halaman jadwal.</p></div>
          </div>
          <div className="qr-form-footer"><span>{published ? 'Batch tersimpan. Pilih “Batch Baru” untuk membuat batch berikutnya.' : valid ? 'QR batch tersedia setelah disimpan.' : 'Periksa produk, jumlah, dan tanggal batch.'}</span><div><button className="qr-secondary-button" onClick={resetForm}><Icon name="history" size={12}/> Batch Baru</button><button className="qr-primary-button" disabled={!valid || busy || Boolean(published)} onClick={publishBatch}><Icon name="qr" size={12}/>{busy ? 'Menyimpan…' : published ? 'Batch Tersimpan' : 'Simpan & Terbitkan QR'}</button></div></div>
        </article>
        <article className="qr-panel history-panel"><div className="qr-panel-heading history-heading"><span className="qr-panel-icon neutral"><Icon name="history" size={14}/></span><div><h2>Riwayat Batch</h2><p>Pilih batch untuk membuka data dan QR yang tersimpan.</p></div><span className="history-count">{batches.length} Batch</span></div><div className="history-table-wrap"><table className="batch-history-table"><thead><tr><th>Kode Batch</th><th>Produk</th><th>Kedaluwarsa</th><th>Jumlah</th><th>Terkirim</th></tr></thead><tbody>{batches.map((item) => <tr key={item.id} onClick={() => loadBatch(item)} tabIndex="0" onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') loadBatch(item); }}><td>{item.batch_code}</td><td>{item.product_name}</td><td>{displayDate(item.expired_at)}</td><td>{Number(item.total_qty).toLocaleString('id-ID')} unit</td><td>{Number(item.shipped_qty).toLocaleString('id-ID')} unit</td></tr>)}</tbody></table>{!batches.length && <p className="factory-table-empty">Belum ada batch.</p>}</div></article>
      </div>
      <aside className="qr-preview-panel"><div className="preview-heading"><div><span>PRATINJAU STIKER BATCH</span><b>{published?.batch_code || batchCode}</b></div><small>{Number(amount || 0).toLocaleString('id-ID')} Unit</small></div><div className="sticker-stage"><div className="qr-sticker"><div className="sticker-brand-row"><div><b>JALURSTOK · PABRIK</b><strong>{product?.name || 'Pilih produk'}</strong><span>QR identitas batch</span></div><span className="sticker-sparkle"><Icon name="qr" size={16}/></span></div><div className="sticker-expiry"><span>BAIK SEBELUM</span><b>{displayDate(expiredAt)}</b></div><div className="qr-code-frame">{qrImage ? <img className="batch-qr-image" src={qrImage} alt={`QR batch ${published?.batch_code}`}/> : <span className="qr-not-ready">Simpan batch untuk membuat QR valid</span>}</div><div className="sticker-bottom"><b>{published?.batch_code || batchCode}</b><span>Produksi {displayDate(producedAt)}</span></div></div></div><div className="preview-footer"><button disabled={!qrImage} onClick={() => window.print()}><Icon name="print" size={12}/> Cetak Stiker Batch</button><p>{published ? 'Kode QR mengarah ke data publik batch.' : 'QR dibuat sesudah batch berhasil disimpan.'}</p></div></aside>
    </section>
    <FactoryMobileNav path="/factory/batches" onNavigate={onNavigate}/>
  </main>;
}
