import { useEffect, useState } from 'react';
import { get } from '../../api.js';
import '../../assets/css/FactoryHistoryPage.css';
import FactoryMobileNav from '../../components/FactoryMobileNav.jsx';

const filters = [['Semua', null], ['Terbit QR', 'QR'], ['Armada', 'ARMADA'], ['Pindai Toko', 'TOKO'], ['Selisih', 'SELISIH']];
const dateText = (value) => value ? new Date(value).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';

function Icon({ type, size = 16 }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    qr: <><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM19 14h2v2h-2zM19 19h2v2h-2zM17 19v2"/></>,
    truck: <><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z"/><circle cx="7.5" cy="18" r="1.5"/><circle cx="17.5" cy="18" r="1.5"/></>,
    check: <><circle cx="12" cy="12" r="9"/><path d="m7 12 3 3 7-7"/></>,
    alert: <><path d="M12 8v5m0 3h.01"/><path d="m10.3 3.9-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.1l-8-14a2 2 0 0 0-3.4 0Z"/></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></>,
    history: <><path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5m4-1v5l3 2"/></>,
    arrow: <><path d="M5 12h14m-6-6 6 6-6 6"/></>,
    package: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="M3 8v9l9 5 9-5V8M12 13v9"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[type]}</svg>;
}

function tone(event) {
  if (event.kind === 'QR_ISSUED') return 'qr';
  if (event.kind === 'SHIPMENT_SENT') return 'truck';
  if (event.status === 'PARTIAL' || event.category === 'SELISIH') return 'alert';
  return 'check';
}

export default function FactoryHistoryPage({ onNavigate, onLogout, user }) {
  const [range, setRange] = useState('7d');
  const [category, setCategory] = useState(null);
  const [search, setSearch] = useState('');
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState(null);
  const [detail, setDetail] = useState(null);
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ range });
    if (category) params.set('category', category);
    if (search.trim()) params.set('search', search.trim());
    get(`/traceability?${params}`).then((result) => {
      if (!active) return;
      setData(result);
      setError('');
      setSelectedBatch((current) => result.events.some((item) => String(item.batch_id) === current)
        ? current : result.events[0] ? String(result.events[0].batch_id) : null);
    }).catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, [range, category, search, revision]);

  useEffect(() => {
    if (!selectedBatch) { setDetail(null); return undefined; }
    let active = true;
    get(`/traceability/batches/${selectedBatch}`).then((result) => { if (active) setDetail(result); })
      .catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, [selectedBatch, revision]);

  useEffect(() => {
    const stream = new EventSource('/api/stream');
    const refresh = () => setRevision((value) => value + 1);
    stream.addEventListener('TRACEABILITY_UPDATED', refresh);
    return () => stream.close();
  }, []);

  const events = data?.events || [];
  const summary = data?.summary;
  const batch = detail?.batch;
  const partial = detail?.timeline?.some((event) => event.status === 'PARTIAL');
  const verification = summary?.verification_rate ?? 0;

  return <main className="factory-app history-app">
    <header className="dash-topbar history-topbar">
      <a className="dash-brand" href="#factory" aria-label="JalurStok"><span className="dash-brand-mark"><Icon type="grid" size={14}/></span><span>JalurStok</span><span className="role-tag">Pabrik</span></a>
      <nav className="dash-nav" aria-label="Navigasi utama">{[['Ringkasan','/factory'],['Peta Toko','/factory/map'],['Buat Batch & QR','/factory/batches'],['Jadwalkan Kirim','/factory/schedule'],['Riwayat','/factory/history'],['Feedback','/factory/feedback']].map(([label,path])=><button key={path} className={path==='/factory/history'?'dash-nav-item selected':'dash-nav-item'} onClick={()=>onNavigate(path)}>{label}</button>)}</nav>
      <div className="dash-actions"><button className="circle-action" onClick={()=>document.querySelector('.history-search')?.focus()} aria-label="Cari"><Icon type="search" size={14}/></button><button className="avatar" aria-label="Keluar" title="Keluar" onClick={onLogout}>{(user?.full_name || 'P').trim()[0]?.toUpperCase()}</button></div>
    </header>
    <section className="history-heading"><div><h1>Riwayat &amp; Jejak Transparan</h1><p>Telusuri perjalanan batch dari penerbitan QR sampai penerimaan di toko.</p></div><div className="history-heading-actions"><span className="history-secure"><Icon type="check" size={13}/> Tercatat otomatis</span><label className="history-range"><Icon type="calendar" size={13}/><select value={range} onChange={(event)=>setRange(event.target.value)} aria-label="Rentang riwayat"><option value="7d">7 Hari Terakhir</option><option value="30d">30 Hari Terakhir</option><option value="all">Semua Waktu</option></select></label></div></section>
    <section className="history-metrics">
      <article className="history-metric"><span>Total Aktivitas Tercatat</span><strong>{(summary?.activities || 0).toLocaleString('id-ID')} Kejadian</strong><small>Batch, armada, dan aktivitas toko</small></article>
      <article className="history-metric"><span>Serah Terima Terverifikasi QR</span><strong>{verification.toLocaleString('id-ID')}%</strong><small>{summary?.received || 0} dari {summary?.shipments || 0} kiriman cocok</small></article>
      <article className="history-metric"><span>Selisih Butuh Konfirmasi</span><strong>{summary?.discrepancies || 0} Catatan</strong><small>{summary?.pending || 0} kiriman menunggu toko</small></article>
    </section>
    <section className="history-content">
      <article className="history-feed"><div className="history-controls"><div className="history-filters">{filters.map(([label,value])=><button key={label} className={category===value?'active':''} onClick={()=>setCategory(value)}>{label}</button>)}</div><label className="history-search"><Icon type="search" size={14}/><input aria-label="Cari batch atau toko" placeholder="Cari batch, toko, atau sopir…" value={search} onChange={(event)=>setSearch(event.target.value)}/></label></div>
        {error&&<p className="history-error" role="alert">{error}</p>}
        <div className="history-list">{events.map((event)=> <button key={event.id} className={`history-event ${String(event.batch_id)===selectedBatch?'selected':''}`} onClick={()=>setSelectedBatch(String(event.batch_id))}><span className={`history-event-icon ${tone(event)}`}><Icon type={tone(event)} size={15}/></span><span className="history-event-copy"><b>{event.title}<small>{event.batch_code}</small></b><span>{event.detail}{event.store_name?` · ${event.store_name}`:''}</span></span><span className="history-event-time">{dateText(event.happened_at)}<i className={event.status==='PARTIAL'?'warning':''}>{event.status==='VERIFIED'?'Cocok QR':event.status==='PARTIAL'?'Butuh cek':event.status==='SHIPPED'?'Dalam perjalanan':event.kind==='QR_ISSUED'?'QR sah':'Tercatat'}</i></span></button>)}{!events.length&&<div className="history-empty">{error||'Belum ada aktivitas pada rentang ini.'}</div>}</div>
      </article>
      <aside className="history-detail">{batch?<><div className="history-detail-head"><div><span>JEJAK BATCH TERPILIH</span><b>{batch.batch_code}</b></div><i className={partial?'warning':''}>{partial?'Ada selisih':batch.verified_count?'Terverifikasi':batch.shipment_count?'Dalam proses':'QR terbit'}</i></div><p>{batch.product} · {Number(batch.total_qty).toLocaleString('id-ID')} unit</p><div className="history-detail-stats"><span>Dikirim <b>{batch.shipped_qty}</b></span><span>Diterima QR <b>{batch.received_qty}</b></span></div><div className="history-timeline">{detail.timeline.map((event)=><div key={event.id}><span className={`history-event-icon ${tone(event)}`}><Icon type={tone(event)} size={13}/></span><section><b>{event.title}</b><small>{dateText(event.happened_at)} WIB · {event.qty} unit</small></section></div>)}</div><div className="history-note"><Icon type="history" size={14}/><span>Jejak ini berasal dari catatan batch, kiriman, penerimaan QR, dan perubahan stok.</span></div><button className="history-action" onClick={()=>onNavigate('/factory/schedule')}>Buka Jadwal Kirim <Icon type="arrow" size={14}/></button></>:<div className="history-empty">Pilih aktivitas untuk melihat detail batch.</div>}</aside>
    </section>
    <FactoryMobileNav path="/factory/history" onNavigate={onNavigate}/>
  </main>;
}
