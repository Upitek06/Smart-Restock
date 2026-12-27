import { useMemo, useState } from 'react';
import '../../assets/css/FactoryQrPage.css';

const initialHistory = [
  { code: 'BCH-2612-B', product: 'Susu UHT Cokelat 200 ml', expires: '31 Des 2026', amount: '240 Dus', status: 'Siap Kirim', tone: 'ready' },
  { code: 'BCH-2612-A', product: 'Air Mineral Gelas 240 ml', expires: '29 Des 2026', amount: '180 Dus', status: 'Prioritas', tone: 'priority' },
  { code: 'BCH-2611-Z', product: 'Mi Instan Goreng (Isi 40)', expires: '27 Des 2026', amount: '120 Dus', status: 'Terkirim', tone: 'sent' },
];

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

function finderCell(x, y, left, top) {
  const dx = x - left;
  const dy = y - top;
  if (dx < 0 || dx > 6 || dy < 0 || dy > 6) return null;
  return dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4);
}

function QrPreview({ value }) {
  const cells = useMemo(() => {
    let seed = [...value].reduce((total, char) => (total * 31 + char.charCodeAt(0)) >>> 0, 371);
    const next = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 0x100000000; };
    const matrix = [];
    for (let y = 0; y < 29; y += 1) {
      for (let x = 0; x < 29; x += 1) {
        const fixed = finderCell(x, y, 0, 0) ?? finderCell(x, y, 22, 0) ?? finderCell(x, y, 0, 22);
        const dark = fixed === null ? next() > .51 : fixed;
        if (dark) matrix.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1"/>);
      }
    }
    return matrix;
  }, [value]);
  return <svg className="batch-qr-visual" viewBox="-3 -3 35 35" role="img" aria-label={`Pratinjau pola QR untuk batch ${value}`}><rect x="-3" y="-3" width="35" height="35" fill="#fff"/>{cells}</svg>;
}

export default function FactoryQrPage({ onNavigate, onLogout, onAnnounce }) {
  const [product, setProduct] = useState('Minyak Goreng Kemasan 2 L');
  const [amount, setAmount] = useState(300);
  const [route, setRoute] = useState('Cibinong & Bogor Barat (7 toko kritis)');
  const [batchSuffix, setBatchSuffix] = useState('C');
  const [published, setPublished] = useState(false);
  const [history, setHistory] = useState(initialHistory);
  const code = `BCH-2612-${batchSuffix}`;

  function publishBatch() {
    setPublished(true);
    setHistory(current => [{ code, product, expires: '02 Jan 2027', amount: `${amount} Dus`, status: 'Siap Kirim', tone: 'ready' }, ...current.slice(0, 2)]);
    onAnnounce?.(`Batch ${code} disimpan dan QR diterbitkan`);
  }

  function resetBatch() {
    setProduct('Minyak Goreng Kemasan 2 L');
    setAmount(300);
    setRoute('Cibinong & Bogor Barat (7 toko kritis)');
    setBatchSuffix(current => String.fromCharCode(current.charCodeAt(0) + 1));
    setPublished(false);
  }

  return <main className="factory-app qr-app">
    <header className="dash-topbar qr-topbar"><a className="dash-brand" href="#dashboard" aria-label="JalurStok"><span className="dash-brand-mark"><Icon name="grid" size={14}/></span><span>JalurStok</span><span className="role-tag">Pabrik</span></a><nav className="dash-nav" aria-label="Navigasi utama">{['Ringkasan', 'Peta Toko', 'Buat Batch & QR', 'Jadwal Kirim'].map((item, index) => <button key={item} className={index === 2 ? 'dash-nav-item selected' : 'dash-nav-item'} onClick={() => { if (index === 0) onNavigate('/factory'); else if (index === 1) onNavigate('/factory/map'); else if (index === 3) onNavigate('/factory/schedule'); else onNavigate('/factory/batches'); }}>{item}{index === 1 && <span className="nav-count">7</span>}</button>)}</nav><div className="dash-actions"><button className="circle-action" aria-label="Pemindai QR" onClick={() => onAnnounce?.('Pemindai QR siap')}><Icon name="qr" size={14}/></button><button className="circle-action notification-action" aria-label="Notifikasi" onClick={() => onAnnounce?.('Tidak ada notifikasi baru')}><Icon name="bell" size={14}/><i/></button><button className="avatar" aria-label="Keluar" onClick={onLogout}>BS</button></div></header>
    <section className="qr-heading"><div><h1>Buat Batch &amp; Stiker QR</h1><p>Terbitkan kode batch produksi dan stiker QR agar toko bisa memindai stok habis langsung ke pabrik.</p></div><div className="qr-heading-actions"><button className="qr-location-button" onClick={() => onAnnounce?.('Lokasi aktif: Pabrik Cibinong · Lini A')}><Icon name="pin" size={12}/> Pabrik Cibinong · Lini A</button><button className="qr-location-button" onClick={() => onNavigate('/factory/map')}><Icon name="grid" size={12}/> Lihat Kebutuhan Toko</button></div></section>
    <section className="qr-content-grid">
      <div className="qr-left-column">
        <article className="qr-panel batch-form-panel"><div className="qr-panel-heading"><span className="qr-panel-icon"><Icon name="qr" size={14}/></span><div><h2>Detail Batch Produksi</h2><p>Setiap dus mendapat kode QR unik yang terhubung ke rute kiriman.</p></div><span className="ready-indicator"><i/> Siap Terbit</span></div>
          <div className="batch-form-grid">
            <label className="qr-field"><span>Nama Produk</span><select value={product} onChange={event => { setProduct(event.target.value); setPublished(false); }}><option>Minyak Goreng Kemasan 2 L</option><option>Susu UHT Cokelat 200 ml</option><option>Air Mineral Gelas 240 ml</option><option>Mi Instan Goreng (Isi 40)</option></select></label>
            <label className="qr-field"><span>Kode Batch</span><div className="code-input"><input value={code} readOnly/><button type="button" aria-label="Buat ulang kode batch" onClick={() => { setBatchSuffix(current => String.fromCharCode(current.charCodeAt(0) + 1)); setPublished(false); }}><Icon name="sync" size={12}/></button></div></label>
            <label className="qr-field"><span>Tanggal Produksi</span><input type="date" defaultValue="2026-12-25"/></label>
            <label className="qr-field"><span>Baik Sebelum (Kedaluwarsa)</span><input type="date" defaultValue="2027-01-02"/></label>
            <div className="qr-field amount-field"><label htmlFor="batch-amount">Jumlah Dus</label><div className="amount-input"><input id="batch-amount" type="number" min="1" value={amount} onChange={event => { setAmount(Number(event.target.value)); setPublished(false); }}/><span>Dus</span></div><div className="amount-presets"><span>Cepat:</span>{[150, 300, 500].map(value => <button key={value} className={amount === value ? 'chosen' : ''} onClick={() => { setAmount(value); setPublished(false); }}>{value} Dus</button>)}</div></div>
            <label className="qr-field route-field"><span>Rute Wilayah Prioritas</span><select value={route} onChange={event => setRoute(event.target.value)}><option>Cibinong &amp; Bogor Barat (7 toko kritis)</option><option>Sentul &amp; Bogor Utara (5 toko menipis)</option><option>Depok &amp; Bekasi (4 toko kritis)</option></select></label>
          </div>
          <div className="qr-form-footer"><span>{amount > 0 ? `1 stiker QR per dus` : 'Isi jumlah dus untuk menerbitkan QR'}</span><div><button className="qr-secondary-button" onClick={resetBatch}><Icon name="history" size={12}/> Atur Ulang</button><button className="qr-primary-button" disabled={!amount} onClick={publishBatch}><Icon name="qr" size={12}/>{published ? 'Batch Tersimpan & QR Terbit' : 'Simpan & Terbitkan QR'}</button></div></div>
        </article>
        <article className="qr-panel history-panel"><div className="qr-panel-heading history-heading"><span className="qr-panel-icon neutral"><Icon name="history" size={14}/></span><div><h2>Riwayat Batch Terbaru</h2><p>Klik baris untuk memuat ulang pranatajuan stiker QR.</p></div><span className="history-count">3 Batch Aktif</span></div><div className="history-table-wrap"><table className="batch-history-table"><thead><tr><th>Kode Batch</th><th>Produk</th><th>Kedaluwarsa</th><th>Jumlah</th><th>Status</th></tr></thead><tbody>{history.map(item => <tr key={`${item.code}-${item.product}`} onClick={() => { setBatchSuffix(item.code.split('-').at(-1)); setProduct(item.product); setPublished(item.code === code); }}><td>{item.code}</td><td>{item.product}</td><td className={item.tone === 'priority' ? 'date-warning' : item.tone === 'sent' ? 'date-critical' : ''}>{item.expires}</td><td>{item.amount}</td><td><span className={`history-status ${item.tone}`}><i/>{item.status}</span></td></tr>)}</tbody></table></div></article>
      </div>
      <aside className="qr-preview-panel"><div className="preview-heading"><div><span>PRATINJAU STIKER QR DUS</span><b>{code}</b></div><small>{amount} Dus</small></div><div className="sticker-stage"><div className="qr-sticker"><div className="sticker-brand-row"><div><b>JALURSTOK · PABRIK CIBINONG</b><strong>{product}</strong><span>Rute: Cibinong &amp; Bogor Barat</span></div><span className="sticker-sparkle"><Icon name="sparkle" size={16}/></span></div><div className="sticker-expiry"><span>BAIK SEBELUM</span><b>02 JAN 2027</b></div><div className="qr-code-frame"><QrPreview value={`${code}-${product}-${amount}`}/></div><div className="sticker-bottom"><b>{code}</b><span>Dibuat 25 Des 2026</span></div></div></div><div className="preview-footer"><button onClick={() => onAnnounce?.(`Mencetak ${amount} stiker QR ${code}`)}><Icon name="print" size={12}/> Cetak Stiker QR Dus</button><p>Siap cetak {amount} label stiker thermal (10 × 10 cm).</p></div></aside>
    </section>
  </main>;
}
