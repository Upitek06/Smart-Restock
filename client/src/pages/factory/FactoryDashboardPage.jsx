import { useEffect, useMemo, useState } from 'react';
import { get } from '../../api.js';
import FactoryMobileNav from '../../components/FactoryMobileNav.jsx';
import '../../assets/css/FactoryDashboard.css';

function Glyph({ name, size = 16 }) {
  const p = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    qr: <><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM19 14h2v2h-2zM19 19h2v2h-2zM17 19v2"/></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z"/><path d="M9 3v15m6-12v15"/></>,
    truck: <><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z"/><circle cx="7.5" cy="18" r="1.5"/><circle cx="17.5" cy="18" r="1.5"/></>,
    package: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="M3 8v9l9 5 9-5V8M12 13v9"/></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{p[name]}</svg>;
}

const statusFor = (store) => store.status_pin === 'MERAH_KRITIS'
  ? { label: 'Kritis', tone: 'critical' }
  : store.status_pin === 'KUNING_MENIPIS'
    ? { label: 'Menipis', tone: 'warning' }
    : { label: store.status_pin.startsWith('ABU_') ? 'Perlu verifikasi' : 'Aman', tone: 'safe' };
const shipmentSuggestion = (store) => Math.max(0, Math.ceil(Number(store.burn_rate || 0) * 3 - Number(store.free_stock || 0)));

export default function FactoryDashboardPage({ onNavigate, onLogout, user }) {
  const [summary, setSummary] = useState(null);
  const [stores, setStores] = useState([]);
  const [batches, setBatches] = useState([]);
  const [filter, setFilter] = useState('Semua');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([get('/factory/summary'), get('/map/stores'), get('/batches')])
      .then(([nextSummary, storeResult, batchResult]) => {
        if (!active) return;
        setSummary(nextSummary);
        setStores(storeResult.stores || []);
        setBatches(batchResult.batches || []);
        setError('');
      })
      .catch((requestError) => { if (active) setError(requestError.message || 'Data pabrik gagal dimuat.'); });
    return () => { active = false; };
  }, [revision]);

  useEffect(() => {
    const stream = new EventSource('/api/stream');
    const refresh = () => setRevision((value) => value + 1);
    stream.addEventListener('MAP_PIN_UPDATED', refresh);
    stream.addEventListener('TRACEABILITY_UPDATED', refresh);
    return () => stream.close();
  }, []);

  const visibleStores = useMemo(() => stores
    .map((store) => ({ ...store, ...statusFor(store), suggested: shipmentSuggestion(store) }))
    .filter((store) => (filter === 'Semua' || store.label === filter)
      && `${store.name} ${store.status_pin}`.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => a.free_stock - b.free_stock), [stores, filter, search]);
  const priority = visibleStores.find((store) => store.tone === 'critical') || visibleStores.find((store) => store.tone === 'warning');
  const readyBatches = batches.filter((batch) => Number(batch.total_qty) > Number(batch.shipped_qty) && Number(batch.days_left) >= 0);
  const today = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date());

  return <main className="factory-app">
    <header className="dash-topbar">
      <a className="dash-brand" href="/factory" onClick={(event) => { event.preventDefault(); onNavigate('/factory'); }} aria-label="JalurStok"><span className="dash-brand-mark"><Glyph name="grid" size={14}/></span><span>JalurStok</span><span className="role-tag">Pabrik</span></a>
      <nav className="dash-nav" aria-label="Navigasi utama">
        {['Ringkasan', 'Peta Toko', 'Buat Batch & QR', 'Jadwalkan Kirim', 'Riwayat', 'Feedback'].map((item, index) => <button key={item} className={index === 0 ? 'dash-nav-item selected' : 'dash-nav-item'} onClick={() => onNavigate(['/factory', '/factory/map', '/factory/batches', '/factory/schedule', '/factory/history', '/factory/feedback'][index])}>{item}</button>)}
      </nav>
      <div className="dash-actions"><button className="circle-action" aria-label="Cari toko" onClick={() => document.querySelector('.factory-store-search')?.focus()}><Glyph name="search" size={15}/></button><button className="circle-action" aria-label="Buka laporan penerima" onClick={() => onNavigate('/factory/receipts')}><Glyph name="bell" size={15}/></button><button className="avatar" aria-label="Keluar" title="Keluar" onClick={onLogout}>{(user?.full_name || user?.email || 'P').trim()[0]?.toUpperCase()}</button></div>
    </header>

    <section className="dash-heading"><div><h1>Ringkasan Stok Toko</h1><p>Pantau stok dari pencatatan toko dan penerimaan kiriman.</p></div><div className="heading-actions"><span className="date-button"><Glyph name="calendar" size={14}/>{today}</span><button className="dark-button" onClick={() => onNavigate('/factory/batches')}><Glyph name="qr" size={14}/> Buat Batch QR</button></div></section>
    {error && <p className="factory-dashboard-error" role="alert">{error}</p>}

    <section className="overview-grid">
      <article className="metric-card"><div className="metric-top"><span>Kebutuhan Pasokan Aktif</span><span>Stok Gudang Pabrik</span></div><div className="metric-main"><strong>{summary?.active_demand ?? '—'} Toko</strong><span className="due-pill desktop-due">{summary?.shipments_today ?? 0} Kiriman Hari Ini</span><span className="due-pill mobile-due">{summary?.critical ?? 0} Kritis</span><strong className="warehouse-amount">{Number(summary?.warehouse_stock || 0).toLocaleString('id-ID')} Unit</strong></div><div className="stock-meter"><i style={{ width: `${summary?.stores ? summary.critical / summary.stores * 100 : 0}%` }}/><i style={{ width: `${summary?.stores ? summary.warning / summary.stores * 100 : 0}%` }}/><i style={{ flex: 1 }}/></div><div className="legend-grid"><div><span className="legend-dot critical-dot"/><span>Stok Kritis</span><b>{summary?.critical ?? 0} Toko</b></div><div><span className="legend-dot warning-dot"/><span>Menipis</span><b>{summary?.warning ?? 0} Toko</b></div><div><span className="legend-dot safe-dot"/><span>Stok Aman</span><b>{summary?.safe ?? 0} Toko</b></div></div></article>
      <article className="priority-card"><div className="priority-top"><span>↗&nbsp; Prioritas Pasokan</span><small>{priority ? statusFor(priority).label : 'Tidak ada'}</small></div><strong>{priority ? `${priority.suggested} Unit` : 'Semua aman'}</strong><p>{priority ? `${priority.name} memiliki ${priority.free_stock} unit bebas. Saran kirim dihitung dari rata-rata penjualan tiga hari.` : 'Tidak ada toko yang membutuhkan pasokan tambahan saat ini.'}</p><button onClick={() => onNavigate(priority ? `/factory/schedule?store_id=${priority.id}&qty=${priority.suggested}` : '/factory/map')}>{priority ? 'Jadwalkan Kiriman' : 'Buka Peta Toko'} <Glyph name="arrow" size={15}/></button></article>
    </section>

    <section className="dashboard-columns">
      <article className="panel store-panel"><div className="panel-heading"><div><h2>Daftar Toko Butuh Kiriman</h2><p>Stok bebas terendah ditampilkan lebih dulu.</p></div><div className="filter-pills">{['Semua', 'Kritis', 'Menipis'].map((item) => <button key={item} className={filter === item ? 'filter-pill active' : 'filter-pill'} onClick={() => setFilter(item)}>{item} ({item === 'Semua' ? stores.length : stores.filter((store) => statusFor(store).label === item).length})</button>)}</div></div><label className="factory-store-search-wrap"><Glyph name="search" size={13}/><input className="factory-store-search" aria-label="Cari toko" placeholder="Cari toko…" value={search} onChange={(event) => setSearch(event.target.value)}/></label><div className="store-table-wrap"><table className="store-table"><thead><tr><th>Toko</th><th>Stok Bebas</th><th>Status</th><th>Aksi Pabrik</th></tr></thead><tbody>{visibleStores.map((store) => <tr key={store.id}><td><b>{store.name}</b><small>Perkiraan penjualan {Number(store.burn_rate || 0).toLocaleString('id-ID')} unit/hari</small></td><td>{store.free_stock} Unit</td><td><span className={`status-badge ${store.tone}`}><i/> {store.label}</span></td><td><button className="row-action" disabled={store.suggested <= 0} onClick={() => onNavigate(`/factory/schedule?store_id=${store.id}&qty=${store.suggested}`)}>{store.suggested > 0 ? `Kirim ${store.suggested}` : 'Stok cukup'}</button></td></tr>)}</tbody></table>{!visibleStores.length && <p className="factory-table-empty">Tidak ada toko yang cocok dengan filter.</p>}</div></article>

      <div className="right-stack"><article className="panel map-panel"><div className="panel-heading compact"><div><h2>Ringkasan Toko</h2><p>{stores.length} toko terdaftar dalam pemantauan</p></div><button className="panel-link" onClick={() => onNavigate('/factory/map')}>Buka Peta</button></div><div className="map-canvas"><svg className="route-svg" viewBox="0 0 520 170" preserveAspectRatio="none" aria-label="Ringkasan sebaran status stok"><path className="road road-main" d="M38 133 C110 105 126 84 197 101 S301 133 370 82 S445 49 494 32"/><path className="road road-side" d="M92 18 C144 63 195 43 232 87 S300 119 329 157"/><path className="route route-hot" d="M102 112 C154 106 201 84 269 84 S340 60 403 41"/><circle cx="102" cy="112" r="12" className="factory-ring"/><circle cx="102" cy="112" r="5" className="factory-center"/>{visibleStores.slice(0, 4).map((store, index) => <circle key={store.id} cx={210 + index * 65} cy={88 + (index % 2) * 35} r="7" className={`map-pin ${store.tone === 'critical' ? 'pin-critical' : store.tone === 'warning' ? 'pin-warning' : 'pin-safe'}`}/>)}</svg><span className="map-label factory-label">Pabrik</span>{visibleStores.slice(0, 3).map((store, index) => <span key={store.id} className={`map-label map-dashboard-label-${index}`}>{store.name}</span>)}</div></article>
      <article className="panel batch-panel"><div className="panel-heading compact"><div><h2>Batch Tersedia</h2></div><button className="panel-link" onClick={() => onNavigate('/factory/batches')}>Kelola</button></div>{readyBatches.slice(0, 3).map((batch) => <div className="batch-row" key={batch.id}><div><b>{batch.batch_code}</b><small>{batch.product_name} · {Number(batch.total_qty - batch.shipped_qty).toLocaleString('id-ID')} unit tersisa</small></div><span className="batch-status green">Tersedia</span></div>)}{!readyBatches.length && <p className="factory-table-empty">Belum ada batch yang bisa dikirim.</p>}</article></div>
    </section>
    <FactoryMobileNav path="/factory" onNavigate={onNavigate}/>
  </main>;
}
