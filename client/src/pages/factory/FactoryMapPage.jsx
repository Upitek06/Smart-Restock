import { useEffect, useMemo, useState } from 'react';
import { get, post } from '../../api.js';
import '../../assets/css/FactoryMap.css';

const storeLabel = (status) => status === 'MERAH_KRITIS' ? ['Kritis', 'critical'] : status === 'MERAH_OVERSTOCK_NEAR_EXP' ? ['Overstok', 'critical'] : status === 'KUNING_MENIPIS' ? ['Menipis', 'warning'] : status.startsWith('ABU_') ? ['Perlu dicek', 'warning'] : ['Aman', 'safe'];

const glyphs = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
  search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></>, bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
  qr: <><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM19 14h2v2h-2zM19 19h2v2h-2zM17 19v2"/></>,
  truck: <><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z"/><circle cx="7.5" cy="18" r="1.5"/><circle cx="17.5" cy="18" r="1.5"/></>,
  plus: <path d="M12 5v14M5 12h14"/>, minus: <path d="M5 12h14"/>, target: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></>,
  arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>, close: <><path d="m6 6 12 12M18 6 6 18"/></>,
};
function Icon({ name, size = 14 }) { return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{glyphs[name]}</svg>; }

export default function FactoryMapPage({ onNavigate, onLogout }) {
  const [activeFilter, setActiveFilter] = useState('Semua');
  const [selectedId, setSelectedId] = useState(null);
  const [query, setQuery] = useState('');
  const [zoom, setZoom] = useState(1);
  const [scheduled, setScheduled] = useState(false);
  const [locations, setLocations] = useState([]);
  const [batches, setBatches] = useState([]);
  const [notice, setNotice] = useState('');
  const selected = locations.find(item => item.id === selectedId) || locations[0];
  useEffect(() => {
    let active = true;
    const refresh = () => Promise.all([get('/map/stores'), get('/batches')]).then(([mapData, batchData]) => {
      if (!active) return;
      const latitudes = mapData.stores.map(store => Number(store.lat));
      const longitudes = mapData.stores.map(store => Number(store.lon));
      const minLat = Math.min(...latitudes), maxLat = Math.max(...latitudes), minLon = Math.min(...longitudes), maxLon = Math.max(...longitudes);
      const stores = mapData.stores.map((store, index) => {
        const [status, type] = storeLabel(store.status_pin);
        return { ...store, short: store.name.length > 17 ? `${store.name.slice(0, 15)}…` : store.name,
          area: store.address || 'Alamat belum diisi', stock: store.free_stock, max: Math.max(60, store.free_stock),
          status, type, x: 80 + (maxLon === minLon ? .5 : (store.lon - minLon) / (maxLon - minLon)) * 600,
          y: 80 + (maxLat === minLat ? .5 : (maxLat - store.lat) / (maxLat - minLat)) * 420,
          distance: `${(Math.hypot(store.lat + 6.595, store.lon - 106.79) * 111).toFixed(1)} km`,
          eta: 'Belum tersedia', shipment: Math.max(1, Math.ceil(Number(store.burn_rate || 1) * 7)),
        };
      });
      setLocations(stores);
      setSelectedId(current => current || stores[0]?.id || null);
      setBatches(batchData.batches);
    }).catch(error => { if (active) setNotice(error.message || 'Data peta gagal dimuat.'); });
    refresh();
    const stream = new EventSource('/api/stream');
    stream.addEventListener('MAP_PIN_UPDATED', refresh);
    return () => { active = false; stream.close(); };
  }, []);
  const filters = [
    { name: 'Semua', count: locations.length }, { name: 'Kritis', count: locations.filter(item => item.type === 'critical').length },
    { name: 'Menipis', count: locations.filter(item => item.type === 'warning').length }, { name: 'Aman', count: locations.filter(item => item.type === 'safe').length },
  ];
  const filtered = useMemo(() => locations.filter(item => {
    const matchesFilter = activeFilter === 'Semua' || (activeFilter === 'Kritis' ? item.type === 'critical' : activeFilter === 'Menipis' ? item.type === 'warning' : activeFilter === 'Aman' ? item.type === 'safe' : false);
    const matchesQuery = `${item.name} ${item.area}`.toLowerCase().includes(query.toLowerCase());
    return matchesFilter && matchesQuery;
  }), [activeFilter, query, locations]);
  const currentBatch = batches.find(item => item.total_qty > item.shipped_qty);

  function schedule() {
    if (!selected) return;
    const batch = batches.find(item => item.total_qty > item.shipped_qty);
    if (!batch) { setNotice('Belum ada stok batch untuk dikirim.'); return; }
    const qty = Math.min(batch.total_qty - batch.shipped_qty, selected.shipment);
    post('/shipments', { batch_id: batch.id, store_id: selected.id, qty }).then(() => {
      setScheduled(true);
      setNotice(`Kiriman ${qty} unit dibuat untuk ${selected.name}.`);
      return Promise.all([get('/map/stores'), get('/batches')]);
    }).then(([mapData, batchData]) => {
      setBatches(batchData.batches);
      setLocations(current => current.map(store => {
        const fresh = mapData.stores.find(item => item.id === store.id);
        return fresh ? { ...store, stock: fresh.free_stock } : store;
      }));
    }).catch(error => setNotice(error.message || 'Kiriman gagal dibuat.'));
  }

  return <main className="factory-app map-app">
    <header className="dash-topbar map-topbar">
      <a className="dash-brand" href="#dashboard" aria-label="JalurStok"><span className="dash-brand-mark"><Icon name="grid" size={14}/></span><span>JalurStok</span><span className="role-tag">Pabrik</span></a>
      <nav className="dash-nav" aria-label="Navigasi utama">
        {['Ringkasan', 'Peta Toko', 'Buat Batch & QR', 'Jadwal Kirim'].map((item, index) => <button key={item} className={item === 'Peta Toko' ? 'dash-nav-item selected' : 'dash-nav-item'} onClick={() => { if (index === 0) onNavigate('/factory'); else if (index === 2) onNavigate('/factory/batches'); else if (index === 3) onNavigate('/factory/schedule'); else onNavigate('/factory/map'); }}>{item}{index === 1 && <span className="nav-count">{filters[1].count}</span>}</button>)}
      </nav>
      <div className="dash-actions"><button className="circle-action" aria-label="Buat batch QR" onClick={() => onNavigate('/factory/batches')}><Icon name="qr" size={14}/></button><button className="circle-action notification-action" aria-label="Status notifikasi" title="Layanan pengiriman notifikasi belum dikonfigurasi" onClick={() => setNotice('Preferensi tersimpan, tetapi layanan pengiriman notifikasi belum dikonfigurasi.')}><Icon name="bell" size={14}/><i/></button><button className="avatar" aria-label="Keluar" title="Keluar" onClick={onLogout}>BS</button></div>
    </header>

    <section className="map-toolbar" aria-label="Filter peta"><label className="map-search"><Icon name="search" size={13}/><input aria-label="Cari toko atau wilayah" placeholder="Cari toko atau wilayah..." value={query} onChange={event => setQuery(event.target.value)}/>{query && <button aria-label="Hapus pencarian" onClick={() => setQuery('')}><Icon name="close" size={12}/></button>}</label><div className="map-filter-list">{filters.map(filter => <button key={filter.name} className={`map-filter ${activeFilter === filter.name ? 'active' : ''}`} onClick={() => setActiveFilter(filter.name)}>{filter.name} ({filter.count})</button>)}</div></section>

    <section className="map-stage" aria-label="Peta distribusi toko">
      <div className="map-geography" style={{ transform: `scale(${zoom})` }}>
      <div className="map-grid"/>
      <div className="map-land-label label-bogor">TITIK TOKO TERDAFTAR</div>
      <svg className="map-terrain" viewBox="0 0 1000 620" preserveAspectRatio="none" role="img" aria-label="Jaringan jalan dan rute distribusi">
        <path className="map-river" d="M-80 408 C80 350 145 385 264 409 S444 451 583 404 S806 328 1080 260"/>
        <path className="map-road road-large" d="M148 100 C250 221 313 293 414 374 S614 515 809 604"/>
        <path className="map-road road-main" d="M-30 500 C160 422 246 363 367 321 S627 248 1030 95"/>
        <path className="map-road road-dash" d="M-30 500 C160 422 246 363 367 321 S627 248 1030 95"/>
        <path className="map-road road-cross" d="M126 0 C212 92 247 164 302 262 S370 419 459 620"/>
        <path className="map-road road-cross" d="M734 0 C697 95 727 200 799 280 S865 408 913 520"/>
        {selected&&<path className="map-route-line" d={`M${250 + (selected.x - 250) * .25} ${330 + (selected.y - 330) * .25} L${selected.x} ${selected.y}`}/>}
      </svg>
      <div className="map-marker factory-marker" style={{ left: '25%', top: '53.2%' }}><span className="factory-marker-pin"/><b>Pabrik</b></div>
      {filtered.map(item => <button key={item.id} className={`store-marker ${item.type} ${selectedId === item.id ? 'chosen' : ''}`} style={{ left: `${item.x / 10}%`, top: `${item.y / 6.2}%` }} onClick={() => { setSelectedId(item.id); setScheduled(false); }} aria-label={`${item.name}, ${item.stock} unit, stok ${item.status}`}><span className="marker-dot"/><span className="marker-label">{item.short} ({item.stock} unit)</span></button>)}

      {filtered.length === 0 && <div className="map-empty">Toko tidak ditemukan. Coba kata kunci atau filter lain.</div>}
      </div>

      {selected&&<aside className="map-detail-card" aria-label={`Detail ${selected.name}`}>
        <div className="map-detail-banner"><span><Icon name="truck" size={11}/> Kirim dari Pabrik</span><small>{currentBatch?.batch_code || 'Belum ada batch'}</small></div>
        <div className="map-detail-content"><div className="map-detail-title"><div><h2>{selected.name}</h2><p>{selected.area} · {selected.distance} dari pabrik</p></div><span className={`detail-status ${selected.type}`}>● {selected.status === 'Kritis' ? 'Stok Kritis' : selected.status}</span></div>
          <div className="map-stock-box"><div className="stock-box-top"><span>Sisa Stok</span><b>{selected.stock} unit</b></div><div className="stock-progress"><i className={selected.type} style={{ width: `${Math.max(7, Math.min(100, selected.stock / selected.max * 100))}%` }}/></div><div className="stock-meta"><span>Laju jual: {Number(selected.burn_rate || 0).toFixed(1)} / hari</span><b>{selected.status}</b></div></div>
          <div className="route-summary"><div><span>Saran Kirim</span><b>{selected.shipment || 0} Dus</b></div><div><span>Estimasi Tiba</span><b>{selected.eta}</b></div></div>
          <button className={`schedule-route-button ${scheduled ? 'scheduled' : ''}`} onClick={schedule}><Icon name={scheduled ? 'target' : 'truck'} size={12}/>{scheduled ? 'Kiriman Dibuat' : `Kirim ${selected.shipment} Unit`}</button>
        </div>
      </aside>}

      <div className="map-legend"><span><i className="legend-factory"/> Pabrik</span><span><i className="legend-critical"/> Kritis</span><span><i className="legend-warning"/> Menipis</span><span><i className="legend-safe"/> Aman</span><div className="map-focus-chips">{selected&&<b>{selected.short} · {selected.stock} unit</b>}{locations.slice(0,2).map(item=><span key={item.id}>{item.short} · {item.stock} unit</span>)}</div></div>
      <div className="map-control-stack"><button aria-label="Perbesar peta" onClick={() => setZoom(value => Math.min(value + .1, 1.3))}><Icon name="plus" size={13}/></button><button aria-label="Perkecil peta" onClick={() => setZoom(value => Math.max(value - .1, .8))}><Icon name="minus" size={13}/></button><button aria-label="Pusatkan peta" onClick={() => { setSelectedId(locations[0]?.id || null); setZoom(1); }}><Icon name="target" size={13}/></button></div>
      <div className="map-bottom-action"><button className="dark-button" onClick={() => onNavigate('/factory/batches')}><Icon name="qr" size={13}/>Buat Batch QR</button>{notice&&<span role="status">{notice}</span>}</div>
    </section>
  </main>;
}
