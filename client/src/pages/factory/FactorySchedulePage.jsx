import { useEffect, useMemo, useState } from 'react';
import { get } from '../../api.js';
import '../../assets/css/FactorySchedulePage.css';
import '../../assets/css/FactoryScheduleInteractions.css';

function clock(value) { return value ? new Date(value).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '—'; }

export default function FactorySchedulePage({ onNavigate, onLogout, user }) {
  const [shipments, setShipments] = useState([]);
  const [filter, setFilter] = useState('Semua');
  const [selectedId, setSelectedId] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function refresh() {
    setBusy(true);
    try {
      const { shipments: rows } = await get('/shipments');
      setShipments(rows);
      setSelectedId(current => rows.some(row => String(row.id) === current) ? current : rows[0] ? String(rows[0].id) : null);
      setMessage('');
    } catch (error) { setMessage(error.message || 'Jadwal kiriman gagal dimuat.'); }
    finally { setBusy(false); }
  }
  useEffect(() => {
    refresh();
    const stream = new EventSource('/api/stream');
    stream.addEventListener('MAP_PIN_UPDATED', refresh);
    stream.addEventListener('PROPOSALS_CHANGED', refresh);
    return () => stream.close();
  }, []);

  const visible = useMemo(() => shipments.filter(item => filter === 'Semua' || (filter === 'Dalam Perjalanan' ? item.status === 'SHIPPED' : item.status === 'RECEIVED')), [filter, shipments]);
  const current = shipments.find(item => String(item.id) === selectedId) || visible[0];
  const underway = shipments.filter(item => item.status === 'SHIPPED').length;
  const received = shipments.filter(item => item.status === 'RECEIVED').length;
  const total = shipments.reduce((sum, item) => sum + item.qty, 0);
  const filters = [['Semua', shipments.length], ['Dalam Perjalanan', underway], ['Sudah Diterima', received]];

  return <main className="factory-app schedule-app">
    <header className="dash-topbar schedule-topbar"><a className="dash-brand" href="#dashboard" aria-label="JalurStok"><span className="dash-brand-mark">JS</span><span>JalurStok</span><span className="role-tag">Pabrik</span></a><nav className="dash-nav" aria-label="Navigasi utama">{[['Ringkasan','/factory'],['Peta Toko','/factory/map'],['Buat Batch & QR','/factory/batches'],['Jadwalkan Kirim','/factory/schedule'],['Riwayat','/factory/history']].map(([label,path])=><button key={path} className={path==='/factory/schedule'?'dash-nav-item selected':'dash-nav-item'} onClick={()=>onNavigate(path)}>{label}</button>)}</nav><div className="dash-actions"><button className="circle-action" aria-label="Muat ulang jadwal" onClick={refresh}>↻</button><button className="avatar" aria-label="Keluar" title="Keluar" onClick={onLogout}>{(user?.full_name || 'P').trim()[0]?.toUpperCase()}</button></div></header>
    <section className="schedule-heading"><div><h1>Kiriman ke Toko</h1><p>Status kiriman berasal dari transaksi pabrik dan konfirmasi penerimaan toko.</p></div><div className="schedule-heading-actions"><button className="schedule-create" onClick={()=>onNavigate('/factory/map')}>＋ Buat Kiriman</button></div></section>
    <section className="schedule-summary"><div className="schedule-wave-panel"><div className="wave-title"><span className="wave-icon">↗</span><div><h2>Ringkasan Distribusi</h2><p>Jumlah kiriman yang tersimpan di JalurStok.</p></div></div><div className="wave-stats"><span>{shipments.length} Kiriman</span><span>{total} Unit</span><span className="wave-critical">{underway} Dalam Perjalanan</span></div><div className="wave-cards"><button className="wave-card wave-green" onClick={()=>setFilter('Dalam Perjalanan')}><div><span>DIKIRIM</span><i/></div><b>{underway} Kiriman</b><small>Menunggu toko menerima barang</small></button><button className="wave-card wave-orange" onClick={()=>setFilter('Sudah Diterima')}><div><span>DITERIMA</span><i/></div><b>{received} Kiriman</b><small>Dikonfirmasi dari akun toko</small></button><button className="wave-card wave-slate" onClick={()=>onNavigate('/factory/batches')}><div><span>BATCH</span><i/></div><b>Lihat batch aktif</b><small>Kelola stok gudang pabrik</small></button></div></div><div className="schedule-kpi-panel"><div className="kpi-caption"><span>Sinkronisasi</span><b>Terhubung ke server</b></div><small>{busy?'Memuat data…':`${shipments.length} data kiriman`}</small><strong>Butuh restok?</strong><span>Pilih toko dari peta untuk membuat kiriman.</span><div className="kpi-footer"><button onClick={refresh}>Perbarui daftar ↻</button></div></div></section>
    {message&&<p role="alert">{message}</p>}
    <section className="schedule-main-grid"><article className="schedule-list-panel"><div className="schedule-list-heading"><div><h2>Riwayat Kiriman</h2><p>Kiriman diproses lewat penerimaan QR di akun toko.</p></div><span className="active-route-count">{visible.length} baris</span></div><div className="schedule-filter-row">{filters.map(([name,count])=><button key={name} className={filter===name?'schedule-filter active':'schedule-filter'} onClick={()=>setFilter(name)}>{name} ({count})</button>)}</div><div className="schedule-route-list">{visible.map(item=><button key={item.id} className={`route-card ${item.status==='SHIPPED'?'travel':'arrived'} ${String(item.id)===selectedId?'selected':''}`} onClick={()=>setSelectedId(String(item.id))}><span className="route-time"><b>#{item.id}</b><small>{clock(item.created_at)}</small></span><span className="route-main-info"><span className="route-title-row"><b>{item.store_name}</b><span className={`route-state ${item.status==='SHIPPED'?'travel':'arrived'}`}><i/>{item.status==='SHIPPED'?'Dalam Perjalanan':'Diterima'}</span></span><small>{item.product} · {item.batch_code}</small><span className="route-driver">Baik sebelum {new Date(`${item.expired_at}T12:00:00`).toLocaleDateString('id-ID')}</span></span><span className="route-quantity"><b>{item.qty} Unit</b><small>{item.received_at?clock(item.received_at):'Menunggu konfirmasi toko'}</small></span></button>)}{!visible.length&&<p>{message||'Belum ada kiriman di kategori ini.'}</p>}</div></article>
      <aside className="schedule-detail-panel">{current?<><div className="manifest-heading"><div><span>KIRIMAN #{current.id}</span><b>{current.batch_code}</b></div><span className={`manifest-status ${current.status==='SHIPPED'?'travel':'arrived'}`}><i/>{current.status==='SHIPPED'?'Dalam Perjalanan':'Diterima'}</span></div><div className="manifest-body"><div className="manifest-title"><h2>Pabrik → {current.store_name}</h2><p>{current.product}</p></div><div className="manifest-route-map"><span className="route-stop done"><i/><b>Batch {current.batch_code}</b><small>{current.qty} unit dibuat {new Date(current.created_at).toLocaleString('id-ID')}</small></span><span className={`route-stop ${current.status==='RECEIVED'?'done':'next'}`}><i/><b>{current.status==='RECEIVED'?'Diterima toko':'Menunggu penerimaan toko'}</b><small>{current.received_at?new Date(current.received_at).toLocaleString('id-ID'):'Toko memindai QR batch untuk menerima.'}</small></span></div><div className="manifest-footer"><span>Baik sebelum {new Date(`${current.expired_at}T12:00:00`).toLocaleDateString('id-ID')}</span><button onClick={()=>onNavigate('/factory/batches')}>Lihat Batch QR</button></div></div><div className="schedule-detail-actions"><button className="confirm-stop-button" disabled>{current.status==='RECEIVED'?'Kiriman sudah diterima':'Menunggu konfirmasi toko'}</button><button className="track-map-button" onClick={()=>onNavigate('/factory/map')}>Buka peta toko</button></div></>:<p>Belum ada kiriman untuk ditampilkan.</p>}</aside></section>
  </main>;
}
