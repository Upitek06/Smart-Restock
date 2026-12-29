import { useEffect, useMemo, useState } from 'react';
import { get } from '../../api.js';
import FactoryMobileNav from '../../components/FactoryMobileNav.jsx';
import '../../assets/css/FactoryMap.css';

const statusFor = (pin) => pin === 'MERAH_KRITIS'
  ? { label: 'Kritis', type: 'critical' }
  : pin === 'KUNING_MENIPIS'
    ? { label: 'Menipis', type: 'warning' }
    : { label: pin?.startsWith('ABU_') ? 'Perlu verifikasi' : 'Aman', type: 'safe' };
const suggestedQty = (store) => Math.max(0, Math.ceil(Number(store.burn_rate || 0) * 3 - Number(store.free_stock || 0)));
const distanceKm = (lat, lon) => {
  const rad = (value) => value * Math.PI / 180;
  const dLat = rad(lat + 6.595);
  const dLon = rad(lon - 106.79);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(-6.595)) * Math.cos(rad(lat)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const glyphs = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
  search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></>, bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
  qr: <><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM19 14h2v2h-2zM19 19h2v2h-2zM17 19v2"/></>,
  truck: <><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z"/><circle cx="7.5" cy="18" r="1.5"/><circle cx="17.5" cy="18" r="1.5"/></>,
  plus: <path d="M12 5v14M5 12h14"/>, minus: <path d="M5 12h14"/>, target: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></>,
  arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>, close: <><path d="m6 6 12 12M18 6 6 18"/></>,
};
function Icon({ name, size = 14 }) { return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{glyphs[name]}</svg>; }

export default function FactoryMapPage({ onNavigate, onLogout, user }) {
  const [locations, setLocations] = useState([]);
  const [activeFilter, setActiveFilter] = useState('Semua');
  const [selectedId, setSelectedId] = useState(null);
  const [query, setQuery] = useState('');
  const [zoom, setZoom] = useState(1);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    get('/map/stores').then((result) => {
      if (!active) return;
      const rows = result.stores || [];
      const lons = rows.map((row) => Number(row.lon));
      const lats = rows.map((row) => Number(row.lat));
      const minLon = Math.min(...lons), maxLon = Math.max(...lons);
      const minLat = Math.min(...lats), maxLat = Math.max(...lats);
      const mapped = rows.map((row) => ({
        ...row,
        ...statusFor(row.status_pin),
        shipment: suggestedQty(row),
        distance: distanceKm(Number(row.lat), Number(row.lon)),
        x: 10 + (maxLon === minLon ? .5 : (Number(row.lon) - minLon) / (maxLon - minLon)) * 80,
        y: 10 + (maxLat === minLat ? .5 : (maxLat - Number(row.lat)) / (maxLat - minLat)) * 80,
      }));
      setLocations(mapped);
      setSelectedId((current) => mapped.some((row) => row.id === current) ? current : mapped[0]?.id ?? null);
      setError('');
    }).catch((requestError) => { if (active) setError(requestError.message || 'Peta toko gagal dimuat.'); });
    return () => { active = false; };
  }, [revision]);

  useEffect(() => {
    const stream = new EventSource('/api/stream');
    const refresh = () => setRevision((value) => value + 1);
    stream.addEventListener('MAP_PIN_UPDATED', refresh);
    return () => stream.close();
  }, []);

  const filters = [
    { name: 'Semua', count: locations.length },
    { name: 'Kritis', count: locations.filter((item) => item.type === 'critical').length },
    { name: 'Menipis', count: locations.filter((item) => item.type === 'warning').length },
    { name: 'Aman', count: locations.filter((item) => item.type === 'safe').length },
  ];
  const filtered = useMemo(() => locations.filter((item) => {
    const matchesFilter = activeFilter === 'Semua' || item.label === activeFilter;
    const matchesQuery = `${item.name} ${item.status_pin}`.toLowerCase().includes(query.trim().toLowerCase());
    return matchesFilter && matchesQuery;
  }), [locations, activeFilter, query]);
  const selected = filtered.find((item) => item.id === selectedId) || filtered[0] || null;
  useEffect(() => { if (selected && selected.id !== selectedId) setSelectedId(selected.id); }, [selected, selectedId]);

  return <main className="factory-app map-app">
    <header className="dash-topbar map-topbar">
      <a className="dash-brand" href="/factory" onClick={(event) => { event.preventDefault(); onNavigate('/factory'); }} aria-label="JalurStok"><span className="dash-brand-mark"><Icon name="grid" size={14}/></span><span>JalurStok</span><span className="role-tag">Pabrik</span></a>
      <nav className="dash-nav" aria-label="Navigasi utama">{[['Ringkasan','/factory'],['Peta Toko','/factory/map'],['Buat Batch & QR','/factory/batches'],['Jadwal Kirim','/factory/schedule'],['Riwayat','/factory/history'],['Feedback','/factory/feedback']].map(([label,path])=><button key={path} className={path==='/factory/map'?'dash-nav-item selected':'dash-nav-item'} onClick={()=>onNavigate(path)}>{label}</button>)}</nav>
      <div className="dash-actions"><button className="circle-action" aria-label="Buka batch QR" onClick={() => onNavigate('/factory/batches')}><Icon name="qr" size={14}/></button><button className="circle-action" aria-label="Buka laporan penerima" onClick={() => onNavigate('/factory/receipts')}><Icon name="bell" size={14}/></button><button className="avatar" aria-label="Keluar" title="Keluar" onClick={onLogout}>{(user?.full_name || user?.email || 'P').trim()[0]?.toUpperCase()}</button></div>
    </header>

    <section className="map-toolbar" aria-label="Filter peta"><label className="map-search"><Icon name="search" size={13}/><input aria-label="Cari toko" placeholder="Cari toko..." value={query} onChange={(event) => setQuery(event.target.value)}/>{query && <button aria-label="Hapus pencarian" onClick={() => setQuery('')}><Icon name="close" size={12}/></button>}</label><div className="map-filter-list">{filters.map((filter) => <button key={filter.name} className={`map-filter ${activeFilter === filter.name ? 'active' : ''}`} onClick={() => setActiveFilter(filter.name)}>{filter.name} ({filter.count})</button>)}</div></section>
    {error && <p className="map-page-error" role="alert">{error}</p>}

    <section className="map-stage" aria-label="Peta distribusi toko">
      <div className="map-geography" style={{ transform: `scale(${zoom})` }}>
        <div className="map-grid"/><div className="map-land-label label-depok">DEPOK</div><div className="map-land-label label-bekasi">WILAYAH TIMUR</div><div className="map-land-label label-bogor">WILAYAH BARAT</div><div className="map-land-label label-sentul">CIBINONG</div>
        <svg className="map-terrain" viewBox="0 0 1000 620" preserveAspectRatio="none" role="img" aria-label="Jaringan jalan distribusi"><path className="map-river" d="M-80 408 C80 350 145 385 264 409 S444 451 583 404 S806 328 1080 260"/><path className="map-road road-large" d="M148 100 C250 221 313 293 414 374 S614 515 809 604"/><path className="map-road road-main" d="M-30 500 C160 422 246 363 367 321 S627 248 1030 95"/><path className="map-road road-dash" d="M-30 500 C160 422 246 363 367 321 S627 248 1030 95"/><path className="map-road road-cross" d="M126 0 C212 92 247 164 302 262 S370 419 459 620"/><path className="map-road road-cross" d="M734 0 C697 95 727 200 799 280 S865 408 913 520"/>{selected && <path className="map-route-line" d={`M250 330 L${selected.x * 10} ${selected.y * 6.2}`}/>}</svg>
        <div className="map-marker factory-marker" style={{ left: '25%', top: '53.2%' }}><span className="factory-marker-pin"/><b>Pabrik Cibinong</b></div>
        {filtered.map((item) => <button key={item.id} className={`store-marker ${item.type} ${selected?.id === item.id ? 'chosen' : ''}`} style={{ left: `${item.x}%`, top: `${item.y}%` }} onClick={() => setSelectedId(item.id)} aria-label={`${item.name}, ${item.free_stock} unit, stok ${item.label}`}><span className="marker-dot"/><span className="marker-label">{item.name} ({item.free_stock})</span></button>)}
        {!filtered.length && <div className="map-empty">Tidak ada toko yang cocok dengan filter.</div>}
      </div>

      {selected && <aside className="map-detail-card" aria-label={`Detail ${selected.name}`}>
        <div className="map-detail-banner"><span><Icon name="truck" size={11}/> Stok Toko</span><small>{selected.status_pin.replaceAll('_', ' ')}</small></div>
        <div className="map-detail-content"><div className="map-detail-title"><div><h2>{selected.name}</h2><p>{selected.distance.toLocaleString('id-ID', { maximumFractionDigits: 1 })} km dari pusat Cibinong</p></div><span className={`detail-status ${selected.type}`}>● {selected.label}</span></div>
          <div className="map-stock-box"><div className="stock-box-top"><span>Stok bebas</span><b>{selected.free_stock} Unit</b></div><div className="stock-progress"><i className={selected.type} style={{ width: `${Math.min(100, Math.max(5, selected.free_stock / Math.max(1, selected.free_stock + selected.burn_rate * 7) * 100))}%` }}/></div><div className="stock-meta"><span>Rata-rata jual: {Number(selected.burn_rate || 0).toLocaleString('id-ID')} unit/hari</span><b>{selected.dos_days == null ? 'Belum cukup data' : `${Number(selected.dos_days).toLocaleString('id-ID')} hari`}</b></div></div>
          <div className="route-summary"><div><span>Saran Kirim</span><b>{selected.shipment} Unit</b></div><div><span>Status Pasokan</span><b>{selected.label}</b></div></div>
          <button className="schedule-route-button" disabled={selected.shipment <= 0} onClick={() => onNavigate(`/factory/schedule?store_id=${selected.id}&qty=${selected.shipment}`)}><Icon name="truck" size={12}/>{selected.shipment > 0 ? `Jadwalkan ${selected.shipment} Unit` : 'Belum perlu dikirim'}</button>
        </div>
      </aside>}

      <div className="map-legend"><span><i className="legend-factory"/> Pabrik</span><span><i className="legend-critical"/> Kritis</span><span><i className="legend-warning"/> Menipis</span><span><i className="legend-safe"/> Aman</span></div>
      <div className="map-control-stack"><button aria-label="Perbesar peta" onClick={() => setZoom((value) => Math.min(value + .1, 1.3))}><Icon name="plus" size={13}/></button><button aria-label="Perkecil peta" onClick={() => setZoom((value) => Math.max(value - .1, .8))}><Icon name="minus" size={13}/></button><button aria-label="Pusatkan peta" onClick={() => { setSelectedId(filtered[0]?.id ?? null); setZoom(1); }}><Icon name="target" size={13}/></button></div>
    </section>
    <FactoryMobileNav path="/factory/map" onNavigate={onNavigate}/>
  </main>;
}
