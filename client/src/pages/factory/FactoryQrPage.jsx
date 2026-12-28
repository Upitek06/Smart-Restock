import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { get, post } from '../../api.js';
import '../../assets/css/FactoryQrPage.css';

function Icon({ name, size = 14 }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    qr: <><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM19 14h2v2h-2zM19 19h2v2h-2zM17 19v2"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    history: <><path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5m4-1v5l3 2"/></>,
    sparkle: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-2-5.8L4 11l6-2.2L12 3Z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    refresh: <><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2"/></>,
    print: <><path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 14h12v7H6z"/></>,
    down: <path d="m7 10 5 5 5-5"/>,
    sync: <><path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.6 9a7 7 0 0 1 11.6-2L20 12M4 12l2.8 5a7 7 0 0 0 11.6-2"/></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function QrPreview({ value }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    let active = true;
    if (value) QRCode.toDataURL(value, { width: 280, margin: 1, errorCorrectionLevel: 'M' }).then(data => { if (active) setSrc(data); }).catch(() => { if (active) setSrc(''); });
    else setSrc('');
    return () => { active = false; };
  }, [value]);
  return src ? <img className="batch-qr-visual" src={src} alt={`QR batch ${value}`}/> : <div className="batch-qr-visual qr-empty">QR tampil setelah batch dibuat</div>;
}

export default function FactoryQrPage({ onNavigate, onLogout, user }) {
  const [productId, setProductId] = useState('');
  const [products, setProducts] = useState([]);
  const [amount, setAmount] = useState(300);
  const [batchSuffix, setBatchSuffix] = useState('C');
  const [published, setPublished] = useState(false);
  const [history, setHistory] = useState([]);
  const [producedAt, setProducedAt] = useState(new Date().toISOString().slice(0, 10));
  const [expiredAt, setExpiredAt] = useState(new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10));
  const [created, setCreated] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const product = products.find(item => String(item.id) === String(productId))?.name || 'Pilih produk';
  const code = `BCH-${producedAt.replaceAll('-', '').slice(2)}-${batchSuffix}`;
  const qrTarget = created?.qr_token ? `${window.location.origin}/qr/${created.qr_token}` : '';

  async function refresh() {
    try {
      const [productData, batchData] = await Promise.all([get('/products'), get('/batches')]);
      setProducts(productData.products);
      setProductId(current => current || String(productData.products[0]?.id ?? ''));
      setHistory(batchData.batches);
    } catch (error) { setMessage(error.message || 'Data batch gagal dimuat.'); }
  }
  useEffect(() => { refresh(); }, []);

  async function publishBatch() {
    if (!productId || !amount) return;
    setBusy(true);
    setMessage('');
    try {
      const result = await post('/batches', { batch_code: code, product_id: Number(productId), produced_at: producedAt, expired_at: expiredAt, total_qty: amount });
      setCreated(result);
      setPublished(true);
      setMessage(`Batch ${result.batch_code} tersimpan.`);
      await refresh();
    } catch (error) { setMessage(error.message || 'Batch gagal disimpan.'); }
    finally { setBusy(false); }
  }

  function resetBatch() {
    setProductId(String(products[0]?.id ?? ''));
    setAmount(300);
    setBatchSuffix(current => String.fromCharCode(current.charCodeAt(0) + 1));
    setPublished(false);
    setCreated(null);
    setMessage('');
  }

  return <main className="factory-app qr-app">
    <header className="dash-topbar qr-topbar"><a className="dash-brand" href="#dashboard" aria-label="JalurStok"><span className="dash-brand-mark"><Icon name="grid" size={14}/></span><span>JalurStok</span><span className="role-tag">Pabrik</span></a><nav className="dash-nav" aria-label="Navigasi utama">{['Ringkasan', 'Peta Toko', 'Buat Batch & QR', 'Jadwal Kirim', 'Riwayat'].map((item, index) => <button key={item} className={index === 2 ? 'dash-nav-item selected' : 'dash-nav-item'} onClick={() => { if (index === 0) onNavigate('/factory'); else if (index === 1) onNavigate('/factory/map'); else if (index === 3) onNavigate('/factory/schedule'); else if (index === 4) onNavigate('/factory/history'); else onNavigate('/factory/batches'); }}>{item}{index === 1 && <span className="nav-count">7</span>}</button>)}</nav><div className="dash-actions"><button className="circle-action" aria-label="Buka riwayat batch" onClick={() => document.querySelector('.history-panel')?.scrollIntoView({ behavior: 'smooth' })}><Icon name="qr" size={14}/></button><button className="circle-action notification-action" aria-label="Status notifikasi" title="Layanan pengiriman notifikasi belum dikonfigurasi" onClick={() => setMessage('Preferensi tersimpan, tetapi layanan pengiriman notifikasi belum dikonfigurasi.')}><Icon name="bell" size={14}/><i/></button><button className="avatar" aria-label="Keluar" onClick={onLogout}>{(user?.full_name || 'P').trim()[0]?.toUpperCase()}</button></div></header>
    <section className="qr-heading"><div><h1>Buat Batch &amp; Stiker QR</h1><p>Terbitkan kode batch produksi dan stiker QR agar toko bisa memindai stok habis langsung ke pabrik.</p></div><div className="qr-heading-actions"><span className="qr-location-button"><Icon name="pin" size={12}/> {user?.organization || 'Profil pabrik'}</span><button className="qr-location-button" onClick={() => onNavigate('/factory/map')}><Icon name="grid" size={12}/> Lihat Kebutuhan Toko</button></div></section>
    <section className="qr-content-grid">
      <div className="qr-left-column">
        <article className="qr-panel batch-form-panel"><div className="qr-panel-heading"><span className="qr-panel-icon"><Icon name="qr" size={14}/></span><div><h2>Detail Batch Produksi</h2><p>Setiap dus mendapat kode QR unik yang terhubung ke rute kiriman.</p></div><span className="ready-indicator"><i/> Siap Terbit</span></div>
          <div className="batch-form-grid">
            <label className="qr-field"><span>Nama Produk</span><select value={productId} onChange={event => { setProductId(event.target.value); setPublished(false); setCreated(null); }} required>{products.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <label className="qr-field"><span>Kode Batch</span><div className="code-input"><input value={code} readOnly/><button type="button" aria-label="Buat ulang kode batch" onClick={() => { setBatchSuffix(current => String.fromCharCode(current.charCodeAt(0) + 1)); setPublished(false); setCreated(null); }}><Icon name="sync" size={12}/></button></div></label>
            <label className="qr-field"><span>Tanggal Produksi</span><input type="date" value={producedAt} onChange={event=>{setProducedAt(event.target.value);setCreated(null);setPublished(false);}}/></label>
            <label className="qr-field"><span>Baik Sebelum (Kedaluwarsa)</span><input type="date" value={expiredAt} onChange={event=>{setExpiredAt(event.target.value);setCreated(null);setPublished(false);}}/></label>
            <div className="qr-field amount-field"><label htmlFor="batch-amount">Jumlah Unit</label><div className="amount-input"><input id="batch-amount" type="number" min="1" value={amount} onChange={event => { setAmount(Number(event.target.value)); setPublished(false); setCreated(null); }}/><span>Unit</span></div><div className="amount-presets"><span>Cepat:</span>{[150, 300, 500].map(value => <button key={value} className={amount === value ? 'chosen' : ''} onClick={() => { setAmount(value); setPublished(false); setCreated(null); }}>{value} Unit</button>)}</div></div>
          </div>
          <div className="qr-form-footer"><span>{amount > 0 ? `1 QR untuk batch ${code}` : 'Isi jumlah untuk menerbitkan QR'}</span><div><button className="qr-secondary-button" onClick={resetBatch}><Icon name="history" size={12}/> Atur Ulang</button><button className="qr-primary-button" disabled={!amount || !productId || busy} onClick={publishBatch}><Icon name="qr" size={12}/>{busy ? 'Menyimpan…' : published ? 'Batch Tersimpan & QR Terbit' : 'Simpan & Terbitkan QR'}</button></div></div>{message&&<p role="status">{message}</p>}
        </article>
        <article className="qr-panel history-panel"><div className="qr-panel-heading history-heading"><span className="qr-panel-icon neutral"><Icon name="history" size={14}/></span><div><h2>Riwayat Batch Terbaru</h2><p>Pilih batch untuk mencetak ulang QR.</p></div><span className="history-count">{history.length} Batch</span></div><div className="history-table-wrap"><table className="batch-history-table"><thead><tr><th>Kode Batch</th><th>Produk</th><th>Kedaluwarsa</th><th>Jumlah</th><th>Status</th></tr></thead><tbody>{history.map(item => {const tone=item.shipped_qty>=item.total_qty?'sent':item.days_left<=2?'priority':'ready'; return <tr key={item.id} onClick={() => { setBatchSuffix(item.batch_code.split('-').at(-1)); setProductId(String(item.product_id)); setProducedAt(item.produced_at); setExpiredAt(item.expired_at); setAmount(item.total_qty); setPublished(true); setCreated({id:item.id,batch_code:item.batch_code,qr_token:item.qr_token}); }}><td>{item.batch_code}</td><td>{item.product}</td><td>{new Date(`${item.expired_at}T12:00:00`).toLocaleDateString('id-ID')}</td><td>{item.total_qty}</td><td><span className={`history-status ${tone}`}><i/>{item.shipped_qty>=item.total_qty?'Terkirim':`${item.shipped_qty} dikirim`}</span></td></tr>;})}{!history.length&&<tr><td colSpan="5">Belum ada batch tersimpan.</td></tr>}</tbody></table></div></article>
      </div>
      <aside className="qr-preview-panel"><div className="preview-heading"><div><span>STIKER QR BATCH</span><b>{created?.batch_code || code}</b></div><small>{amount} Unit</small></div><div className="sticker-stage"><div className="qr-sticker"><div className="sticker-brand-row"><div><b>JALURSTOK · PABRIK</b><strong>{product}</strong><span>QR batch untuk toko dan pembeli</span></div><span className="sticker-sparkle"><Icon name="sparkle" size={16}/></span></div><div className="sticker-expiry"><span>BAIK SEBELUM</span><b>{new Date(`${expiredAt}T12:00:00`).toLocaleDateString('id-ID')}</b></div><div className="qr-code-frame"><QrPreview value={qrTarget}/></div><div className="sticker-bottom"><b>{created?.batch_code || code}</b><span>{created?.qr_token || 'Simpan batch untuk menerbitkan QR'}</span></div></div></div><div className="preview-footer"><button disabled={!created} onClick={() => window.print()}><Icon name="print" size={12}/> Cetak Stiker QR</button><p>{created ? qrTarget : 'QR asli dibuat setelah batch tersimpan.'}</p></div></aside>
    </section>
  </main>;
}
