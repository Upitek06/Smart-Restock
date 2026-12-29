import { useEffect, useMemo, useState } from 'react';
import { get, post } from '../../api.js';
import FactoryMobileNav from '../../components/FactoryMobileNav.jsx';
import '../../assets/css/FactorySchedulePage.css';
import '../../assets/css/FactoryScheduleInteractions.css';

function localDate(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}
const timeLabel = (value) => value ? new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }).format(new Date(value)) : '—';
const datePart = (value) => value ? new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(value)) : '';
const jakartaDateTimeToIso = (value) => {
  if (!value) return null;
  const [date, time] = value.split('T');
  return new Date(`${date}T${time}:00+07:00`).toISOString();
};

function Icon({ name, size = 14 }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z"/><path d="M9 3v15m6-12v15"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    truck: <><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z"/><circle cx="7.5" cy="18" r="1.5"/><circle cx="17.5" cy="18" r="1.5"/></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    qr: <><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM19 14h2v2h-2zM19 19h2v2h-2zM17 19v2"/></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

export default function FactorySchedulePage({ onNavigate, onLogout, user }) {
  const [shipments, setShipments] = useState([]);
  const [batches, setBatches] = useState([]);
  const [stores, setStores] = useState([]);
  const [filter, setFilter] = useState('Semua');
  const [selectedId, setSelectedId] = useState(null);
  const [scheduleDate, setScheduleDate] = useState(localDate());
  const [showForm, setShowForm] = useState(false);
  const [batchId, setBatchId] = useState('');
  const [storeId, setStoreId] = useState(() => new URLSearchParams(window.location.search).get('store_id') || '');
  const [amount, setAmount] = useState(() => new URLSearchParams(window.location.search).get('qty') || '');
  const [driver, setDriver] = useState('');
  const [plate, setPlate] = useState('');
  const [eta, setEta] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([get('/shipments'), get('/batches'), get('/map/stores')]).then(([shipmentResult, batchResult, storeResult]) => {
      if (!active) return;
      setShipments(shipmentResult.shipments || []);
      setBatches(batchResult.batches || []);
      setStores(storeResult.stores || []);
      setBatchId((current) => current || String(batchResult.batches?.find((batch) => batch.total_qty > batch.shipped_qty)?.id || ''));
      setStoreId((current) => current || String(storeResult.stores?.[0]?.id || ''));
      setSelectedId((current) => current || shipmentResult.shipments?.[0]?.id || null);
      setError('');
    }).catch((requestError) => { if (active) setError(requestError.message || 'Jadwal kiriman gagal dimuat.'); });
    return () => { active = false; };
  }, [revision]);

  useEffect(() => {
    const stream = new EventSource('/api/stream');
    const refresh = () => setRevision((value) => value + 1);
    stream.addEventListener('MAP_PIN_UPDATED', refresh);
    stream.addEventListener('TRACEABILITY_UPDATED', refresh);
    return () => stream.close();
  }, []);

  const datedShipments = shipments.filter((item) => datePart(item.created_at) === scheduleDate);
  const counts = {
    Semua: datedShipments.length,
    'Dalam Perjalanan': datedShipments.filter((item) => item.status === 'SHIPPED').length,
    Diterima: datedShipments.filter((item) => item.status === 'RECEIVED').length,
  };
  const visibleRoutes = useMemo(() => datedShipments.filter((item) => filter === 'Semua' || (filter === 'Dalam Perjalanan' ? item.status === 'SHIPPED' : item.status === 'RECEIVED')), [datedShipments, filter]);
  const current = visibleRoutes.find((item) => item.id === selectedId) || visibleRoutes[0] || null;
  const availableBatches = batches.filter((batch) => Number(batch.total_qty) > Number(batch.shipped_qty) && Number(batch.days_left) >= 0);
  const selectedBatch = availableBatches.find((batch) => String(batch.id) === String(batchId));
  const selectedStore = stores.find((store) => String(store.id) === String(storeId));
  const quantityValid = Number.isInteger(Number(amount)) && Number(amount) > 0 && Number(amount) <= Number(selectedBatch?.total_qty || 0) - Number(selectedBatch?.shipped_qty || 0);

  async function createShipment(event) {
    event.preventDefault();
    if (!selectedBatch || !selectedStore || !quantityValid || busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const result = await post('/shipments', {
        batch_id: Number(batchId), store_id: Number(storeId), qty: Number(amount),
        driver_name: driver.trim(), vehicle_plate: plate.trim(), eta_at: jakartaDateTimeToIso(eta),
      });
      setNotice(`Kiriman ${result.id} tersimpan dan berstatus dalam perjalanan.`);
      setScheduleDate(localDate());
      setFilter('Semua');
      setSelectedId(result.id);
      setShowForm(false);
      setAmount('');
      setRevision((value) => value + 1);
    } catch (requestError) { setError(requestError.message || 'Kiriman gagal dijadwalkan.'); }
    finally { setBusy(false); }
  }

  const dateText = new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' }).format(new Date(`${scheduleDate}T12:00:00Z`));

  return <main className="factory-app schedule-app">
    <header className="dash-topbar schedule-topbar"><a className="dash-brand" href="/factory" onClick={(event) => { event.preventDefault(); onNavigate('/factory'); }} aria-label="JalurStok"><span className="dash-brand-mark"><Icon name="grid" size={14}/></span><span>JalurStok</span><span className="role-tag">Pabrik</span></a><nav className="dash-nav" aria-label="Navigasi utama">{[['Ringkasan','/factory'],['Peta Toko','/factory/map'],['Buat Batch & QR','/factory/batches'],['Jadwalkan Kirim','/factory/schedule'],['Riwayat','/factory/history'],['Feedback','/factory/feedback']].map(([label,path])=><button key={path} className={path==='/factory/schedule'?'dash-nav-item selected':'dash-nav-item'} onClick={()=>onNavigate(path)}>{label}</button>)}</nav><div className="dash-actions"><button className="circle-action" aria-label="Buka peta toko" onClick={() => onNavigate('/factory/map')}><Icon name="map" size={14}/></button><button className="circle-action notification-action" aria-label="Buka laporan penerima" onClick={() => onNavigate('/factory/receipts')}><Icon name="bell" size={14}/></button><button className="avatar" aria-label="Keluar" onClick={onLogout}>{(user?.full_name || user?.email || 'P').trim()[0]?.toUpperCase()}</button></div></header>
    <section className="schedule-heading"><div><h1>Jadwal Pengiriman</h1><p>Kiriman berstatus dalam perjalanan sampai toko melakukan penerimaan QR.</p></div><div className="schedule-heading-actions"><label className="schedule-date"><Icon name="calendar" size={12}/> {dateText}<input aria-label="Pilih tanggal jadwal" type="date" value={scheduleDate} onChange={(event) => { setScheduleDate(event.target.value); setSelectedId(null); }}/></label><button className="schedule-create" onClick={() => setShowForm((value) => !value)}><Icon name="truck" size={12}/>{showForm ? 'Tutup Form' : 'Buat Kiriman'}</button></div></section>
    {error && <p className="schedule-page-error" role="alert">{error}</p>}{notice && <p className="schedule-page-notice" role="status">{notice}</p>}
    {showForm && <form className="schedule-create-form" onSubmit={createShipment}><label>Batch<select value={batchId} onChange={(event) => setBatchId(event.target.value)} required><option value="">Pilih batch</option>{availableBatches.map((batch) => <option key={batch.id} value={batch.id}>{batch.batch_code} · {batch.product_name} · sisa {batch.total_qty - batch.shipped_qty}</option>)}</select></label><label>Toko<select value={storeId} onChange={(event) => setStoreId(event.target.value)} required><option value="">Pilih toko</option>{stores.map((store) => <option key={store.id} value={store.id}>{store.name} · {store.free_stock} unit</option>)}</select></label><label>Jumlah Unit<input type="number" min="1" max={selectedBatch ? selectedBatch.total_qty - selectedBatch.shipped_qty : undefined} step="1" value={amount} onChange={(event) => setAmount(event.target.value)} required/></label><label>Nama Sopir<input value={driver} maxLength="120" onChange={(event) => setDriver(event.target.value)} placeholder="Opsional"/></label><label>Plat Kendaraan<input value={plate} maxLength="24" onChange={(event) => setPlate(event.target.value)} placeholder="Opsional"/></label><label>Estimasi Tiba (WIB)<input type="datetime-local" value={eta} onChange={(event) => setEta(event.target.value)}/></label><button className="schedule-create" type="submit" disabled={!quantityValid || busy || !availableBatches.length}>{busy ? 'Menyimpan…' : 'Simpan Kiriman'}</button></form>}
    <section className="schedule-summary"><div className="schedule-wave-panel"><div className="wave-title"><span className="wave-icon"><Icon name="truck" size={13}/></span><div><h2>Status Kiriman</h2><p>Ringkasan data kiriman pada tanggal yang dipilih.</p></div></div><div className="wave-stats"><span>{counts.Semua} Kiriman</span><span>{counts['Dalam Perjalanan']} Dalam Perjalanan</span><span className="wave-critical">{counts.Diterima} Diterima</span></div><div className="wave-cards"><button className="wave-card wave-green" onClick={() => setFilter('Dalam Perjalanan')}><div><span>DALAM PERJALANAN</span><i/></div><b>{counts['Dalam Perjalanan']} Kiriman</b><small>Menunggu scan penerimaan dari toko</small></button><button className="wave-card wave-orange" onClick={() => setFilter('Diterima')}><div><span>DITERIMA</span><i/></div><b>{counts.Diterima} Kiriman</b><small>Sudah dikonfirmasi toko</small></button><button className="wave-card wave-slate" onClick={() => onNavigate('/factory/receipts')}><div><span>LAPORAN PENERIMA</span><i/></div><b>Buka laporan</b><small>Periksa selisih atau kerusakan</small></button></div></div><div className="schedule-kpi-panel"><div className="kpi-caption"><span>Persediaan batch</span><b>{availableBatches.length} Batch</b></div><small>Batch valid yang masih memiliki unit untuk dikirim</small><strong>{availableBatches.reduce((total, batch) => total + Number(batch.total_qty - batch.shipped_qty), 0).toLocaleString('id-ID')} Unit tersedia</strong><span>{stores.length} toko terhubung</span><div className="kpi-footer">Lihat stok <button onClick={() => onNavigate('/factory/map')}>Buka Peta <Icon name="arrow" size={12}/></button></div></div></section>
    <section className="schedule-main-grid"><article className="schedule-list-panel"><div className="schedule-list-heading"><div><h2>Daftar Kiriman</h2><p>Data berasal dari batch dan pengiriman yang tersimpan.</p></div><span className="active-route-count">{datedShipments.length} Kiriman</span></div><div className="schedule-filter-row">{['Semua', 'Dalam Perjalanan', 'Diterima'].map((name) => <button key={name} className={filter === name ? 'schedule-filter active' : 'schedule-filter'} onClick={() => setFilter(name)}>{name} ({counts[name]})</button>)}</div><div className="schedule-route-list">{visibleRoutes.map((item) => { const tone = item.status === 'RECEIVED' ? 'arrived' : 'travel'; return <button key={item.id} className={`route-card ${tone} ${selectedId === item.id ? 'selected' : ''}`} onClick={() => setSelectedId(item.id)}><span className="route-time"><b>{timeLabel(item.created_at)}</b><small>WIB</small></span><span className="route-main-info"><span className="route-title-row"><b>{item.store_name}</b><span className={`route-state ${tone}`}><i/>{item.status === 'RECEIVED' ? 'Diterima' : 'Dalam Perjalanan'}</span></span><small>{item.batch_code} · {item.product_name}</small><span className="route-driver">{item.driver_name || 'Sopir belum diisi'} · {item.vehicle_plate || 'Plat belum diisi'}</span></span><span className="route-quantity"><b>{item.qty} Unit</b><small>{item.received_qty == null ? 'Menunggu scan' : `${item.received_qty} diterima`}</small></span></button>; })}{!visibleRoutes.length && <div className="schedule-empty">Tidak ada kiriman pada tanggal dan filter ini.</div>}</div></article>
      <aside className="schedule-detail-panel">{current ? <><div className="manifest-heading"><div><span>KIRIMAN · #{current.id}</span><b>{current.batch_code}</b></div><span className={`manifest-status ${current.status === 'RECEIVED' ? 'arrived' : 'travel'}`}><i/>{current.status === 'RECEIVED' ? 'Diterima' : 'Dalam Perjalanan'}</span></div><div className="manifest-body"><div className="manifest-title"><h2>{current.store_name}</h2><p>{current.product_name}</p></div><div className="manifest-route-map"><div className="manifest-line"/><span className="route-stop done"><i/><b>Batch {current.batch_code}</b><small>{current.qty} unit · dibuat {timeLabel(current.created_at)} WIB</small></span><span className={`route-stop ${current.status === 'RECEIVED' ? 'done' : 'next'}`}><i/><b>Penerimaan Toko</b><small>{current.received_at ? `Dikonfirmasi ${timeLabel(current.received_at)} WIB · ${current.received_qty} unit diterima` : 'Menunggu scan QR oleh toko'}</small></span></div><div className="manifest-footer"><span><Icon name="qr" size={11}/> {current.driver_name || 'Sopir belum diisi'} · {current.vehicle_plate || 'Plat belum diisi'}</span>{current.eta_at && <small>ETA {timeLabel(current.eta_at)} WIB</small>}</div></div><div className="schedule-detail-actions"><button className="confirm-stop-button" onClick={() => onNavigate('/factory/receipts')} disabled={current.status !== 'RECEIVED'}><Icon name="check" size={12}/> Lihat Laporan Penerima</button><button className="track-map-button" onClick={() => onNavigate('/factory/map')}><Icon name="pin" size={12}/> Pantau Stok Toko</button></div></> : <div className="schedule-empty">Pilih tanggal dengan kiriman atau buat kiriman baru.</div>}</aside></section>
    <FactoryMobileNav path="/factory/schedule" onNavigate={onNavigate}/>
  </main>;
}
