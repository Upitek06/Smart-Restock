import { useMemo, useRef, useState } from 'react';
import '../../assets/css/FactorySchedulePage.css';
import '../../assets/css/FactoryScheduleInteractions.css';

const routes = [
  { id: 'B-9241-KXT', start: '07:15', end: '09:05', origin: 'Cibinong', destination: 'Bogor Barat', product: 'Minyak Goreng 2L, Susu UHT Cokelat', driver: 'Hendra Wijaya', plate: 'B 9241 KXT', amount: 280, stops: 4, completed: 2, status: 'Dalam Perjalanan', tone: 'travel', active: true },
  { id: 'B-9242-XZT', start: '08:15', end: '10:00', origin: 'Cibinong', destination: 'Sentul & Depok', product: 'Air Mineral Gelas 240 ml, Biskuit Kaleng', driver: 'Budi Hartono', plate: 'B 9242 XZT', amount: 240, stops: 4, completed: 3, status: 'Dalam Perjalanan', tone: 'travel' },
  { id: 'F-1088-WB', start: '10:08', end: '12:00', origin: 'Cibinong', destination: 'Bekasi Timur', product: 'Mi Instan Goreng, Gula Pasir 1 kg', driver: 'Agus Setiawan', plate: 'F 1088 WB', amount: 310, stops: 3, completed: 0, status: 'Muat Barang', tone: 'loading' },
  { id: 'B-9245-TR', start: '11:38', end: '13:10', origin: 'Cibinong', destination: 'Depok Tengah', product: 'Susu Pasteurisasi 250 ml, Yogurt Cup', driver: 'Dedi Kurniawan', plate: 'B 9245 TR', amount: 190, stops: 3, completed: 0, status: 'Muat Barang', tone: 'loading' },
  { id: 'F-0678-WB', start: '06:08', end: '07:00', origin: 'Cibinong', destination: 'Bogor Kota', product: 'Minyak Goreng 2L, Tepung Terigu 1 kg', driver: 'Slamet Riyadi', plate: 'F 0678 WB', amount: 220, stops: 3, completed: 3, status: 'Tiba di Toko', tone: 'arrived' },
  { id: 'B-9243-CY', start: '06:38', end: '07:30', origin: 'Cibinong', destination: 'Citeureup', product: 'Air Mineral Botol 600 ml, Teh Kemasan', driver: 'Yusuf Pratama', plate: 'B 9243 CY', amount: 180, stops: 3, completed: 3, status: 'Tiba di Toko', tone: 'arrived' },
];

function Icon({ name, size = 14 }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z"/><path d="M9 3v15m6-12v15"/></>, bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    truck: <><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z"/><circle cx="7.5" cy="18" r="1.5"/><circle cx="17.5" cy="18" r="1.5"/></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    qr: <><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM19 14h2v2h-2zM19 19h2v2h-2zM17 19v2"/></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

export default function FactorySchedulePage({ onNavigate, onLogout }) {
  const [filter, setFilter] = useState('Semua');
  const [selectedId, setSelectedId] = useState('B-9241-KXT');
  const [notice, setNotice] = useState('');
  const [scheduleDate, setScheduleDate] = useState('2026-12-24');
  const dateInputRef = useRef(null);
  const displayDate = scheduleDate ? new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${scheduleDate}T12:00:00`)) : 'Pilih tanggal';
  const current = routes.find(route => route.id === selectedId) || routes[0];
  const filters = [
    { name: 'Semua', count: 6 },
    { name: 'Dalam Perjalanan', count: 2 },
    { name: 'Muat Barang', count: 2 },
    { name: 'Tiba di Toko', count: 2 },
  ];
  const visibleRoutes = useMemo(() => routes.filter(route => filter === 'Semua' || route.status === filter), [filter]);

  function selectFilter(name) {
    setFilter(name);
    const match = routes.find(route => name === 'Semua' || route.status === name);
    if (match) setSelectedId(match.id);
  }

  function confirmArrival() {
    setNotice(`Titik pengiriman berikutnya untuk ${current.id} dikonfirmasi.`);
    window.clearTimeout(window.__scheduleNotice);
    window.__scheduleNotice = window.setTimeout(() => setNotice(''), 2600);
  }

  function showNotification() {
    setNotice('Belum ada notifikasi baru untuk jadwal pengiriman.');
    window.clearTimeout(window.__scheduleNotice);
    window.__scheduleNotice = window.setTimeout(() => setNotice(''), 2600);
  }

  function openDatePicker() {
    const input = dateInputRef.current;
    if (!input) return;
    if (typeof input.showPicker === 'function') input.showPicker();
    else input.click();
  }

  return <main className="factory-app schedule-app">
    <header className="dash-topbar schedule-topbar"><a className="dash-brand" href="#dashboard" aria-label="JalurStok"><span className="dash-brand-mark"><Icon name="grid" size={14}/></span><span>JalurStok</span><span className="role-tag">Pabrik</span></a><nav className="dash-nav" aria-label="Navigasi utama">{['Ringkasan', 'Peta Toko', 'Buat Batch & QR', 'Jadwalkan Kirim'].map((item, index) => <button key={item} className={index === 3 ? 'dash-nav-item selected' : 'dash-nav-item'} onClick={() => { if (index === 0) onNavigate('/factory'); else if (index === 1) onNavigate('/factory/map'); else if (index === 2) onNavigate('/factory/batches'); else onNavigate('/factory/schedule'); }}>{item}{index === 1 && <span className="nav-count">7</span>}</button>)}</nav><div className="dash-actions"><button className="circle-action" aria-label="Peta" onClick={() => onNavigate('/factory/map')}><Icon name="map" size={14}/></button><button className="circle-action notification-action" aria-label="Notifikasi" onClick={showNotification}><Icon name="bell" size={14}/><i/></button><button className="avatar" aria-label="Keluar" onClick={onLogout}>BS</button></div></header>

    <section className="schedule-heading"><div><h1>Jadwal Pengiriman Armada</h1><p>Pantau keberangkatan truk dari Pabrik Cibinong ke toko prioritas dan perbarui titik tiba secara langsung.</p></div><div className="schedule-heading-actions"><button className="schedule-date" onClick={openDatePicker}><Icon name="calendar" size={12}/> {displayDate}</button><input ref={dateInputRef} className="schedule-date-input" type="date" value={scheduleDate} aria-label="Pilih tanggal jadwal" onChange={event => { setScheduleDate(event.target.value); setNotice('Tanggal jadwal diperbarui.'); window.clearTimeout(window.__scheduleNotice); window.__scheduleNotice = window.setTimeout(() => setNotice(''), 2600); }}/><button className="schedule-create" onClick={() => onNavigate('/factory/batches')}><Icon name="truck" size={12}/> Jadwalkan Kiriman</button></div></section>

    <section className="schedule-summary"><div className="schedule-wave-panel"><div className="wave-title"><span className="wave-icon"><Icon name="truck" size={13}/></span><div><h2>Gelombang Keberangkatan Hari Ini</h2><p>Armada prioritas berangkat dari 3 gelombang agar dampak pasokan tidak menumpuk.</p></div></div><div className="wave-stats"><span>6 Truk</span><span>1.420 Dus</span><span className="wave-critical">7 Toko Kritis</span></div><div className="wave-cards"><button className="wave-card wave-green" onClick={() => selectFilter('Dalam Perjalanan')}><div><span>PAGI · 06:00–08:00</span><i/></div><b>4 Armada · 920 Dus</b><small>2 tiba di toko, 2 di jalan</small></button><button className="wave-card wave-orange" onClick={() => selectFilter('Muat Barang')}><div><span>SIANG · 10:00–12:00</span><i/></div><b>2 Armada · 500 Dus</b><small>Setengah muat &amp; siap QR</small></button><button className="wave-card wave-slate" onClick={() => setNotice('Gelombang sore belum memiliki armada.')}><div><span>SORE · 13:00–15:00</span><i/></div><b>Slot Siap · 2 Armada</b><small>Siap untuk kiriman mendadak</small></button></div></div><div className="schedule-kpi-panel"><div className="kpi-caption"><span>↗ Sebaran Pengiriman</span><b>94,4% Tepat Waktu</b></div><small>Armada Terdaftar: 18 Unit</small><strong>Minimarket Sari Makmur</strong><span>Estimasi tiba 09:05 WIB · 110 Dus</span><div className="kpi-footer">Rute tiba 14 menit lebih awal <button onClick={() => onNavigate('/factory/map')}>Buka Peta <Icon name="arrow" size={12}/></button></div></div></section>

    <section className="schedule-main-grid"><article className="schedule-list-panel"><div className="schedule-list-heading"><div><h2>Daftar Keberangkatan Armada</h2><p>Setiap armada memiliki fase armada: baru berangkat, perlu muat barang, hingga tiba.</p></div><span className="active-route-count">6 Armada</span></div><div className="schedule-filter-row">{filters.map(item => <button key={item.name} className={filter === item.name ? 'schedule-filter active' : 'schedule-filter'} onClick={() => selectFilter(item.name)}>{item.name} ({item.count})</button>)}</div><div className="schedule-route-list">{visibleRoutes.map(route => <button key={route.id} className={`route-card ${route.tone} ${selectedId === route.id ? 'selected' : ''}`} onClick={() => { setSelectedId(route.id); setNotice(''); }}><span className="route-time"><b>{route.start}</b><small>WIB</small></span><span className="route-main-info"><span className="route-title-row"><b>{route.origin} → {route.destination}</b><span className={`route-state ${route.tone}`}><i/>{route.status}</span></span><small>{route.product}</small><span className="route-driver">{route.driver} · {route.plate}</span></span><span className="route-quantity"><b>{route.amount} Dus</b><span className={`route-progress ${route.tone}`}><i style={{ width: `${route.completed / route.stops * 100}%` }}/></span><small>{route.completed}/{route.stops}</small></span></button>)}</div></article>

      <aside className="schedule-detail-panel"><div className="manifest-heading"><div><span>PLAT ARMADA · {current.plate}</span><b>{current.id.replaceAll('-', ' ')}</b></div><span className={`manifest-status ${current.tone}`}><i/>{current.status}</span></div><div className="manifest-body"><div className="manifest-title"><h2>{current.origin} → {current.destination}</h2><p>Supir: {current.driver} · {current.stops} titik</p></div><div className="manifest-route-map"><div className="manifest-line"/><span className="route-stop done"><i/><b>Pabrik Cibinong · Lini A</b><small>Berangkat {current.start} WIB</small></span><span className="route-stop done"><i/><b>Toko Berkah · 280 Dus</b><small>Tiba {current.start} WIB · Muat 0 Dus</small></span><span className="route-stop next"><i/><b>Minimarket Sari Makmur · 110 Dus</b><small>Estimasi {current.end} WIB</small></span><span className="route-stop pending"><i/><b>Toko Sumber Rejeki · 80 Dus</b><small>Estimasi {current.end} WIB</small></span></div><div className="manifest-footer"><span><Icon name="qr" size={11}/> BCH-2612-B</span><button onClick={() => onNavigate('/factory/map')}>Lihat Stok QR</button></div></div><div className="schedule-detail-actions"><button className="confirm-stop-button" onClick={confirmArrival}><Icon name="check" size={12}/> Konfirmasi Tiba di Titik Berikutnya</button><button className="track-map-button" onClick={() => onNavigate('/factory/map')}><Icon name="pin" size={12}/> Pantau Posisi di Peta Toko</button></div></aside></section>
    {notice && <div className="schedule-toast" role="status">{notice}</div>}
  </main>;
}
