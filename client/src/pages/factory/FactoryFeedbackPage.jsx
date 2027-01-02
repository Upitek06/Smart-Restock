import { useEffect, useState } from 'react';
import { get, patch } from '../../api.js';
import '../../assets/css/FactoryDashboard.css';
import '../../assets/css/FactoryFeedbackPage.css';
import FactoryMobileNav from '../../components/FactoryMobileNav.jsx';

const filters = [['Semua', null, null], ['Bintang 5', null, '5'], ['Bintang 4', null, '4'], ['Tindak Lanjut', 'FOLLOW_UP', null]];
const timeLabel = (value) => value ? new Date(value).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
const speedLabel = { FAST: 'Cepat Laku', NORMAL: 'Stabil', SLOW: 'Perlu Dorongan' };

function Icon({ name, size = 15 }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></>,
    star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/>,
    box: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="M3 8v9l9 5 9-5V8M12 13v9"/></>,
    alert: <><path d="M12 8v5m0 3h.01"/><path d="m10.3 3.9-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.1l-8-14a2 2 0 0 0-3.4 0Z"/></>,
    check: <><circle cx="12" cy="12" r="9"/><path d="m7 12 3 3 7-7"/></>,
    clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
    package: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="M3 8v9l9 5 9-5V8M12 13v9"/></>,
    arrow: <><path d="M5 12h14m-6-6 6 6-6 6"/></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function stars(value) { return `★ ${Number(value || 0).toFixed(1)}`; }

export default function FactoryFeedbackPage({ onNavigate, onLogout, user }) {
  const [status, setStatus] = useState(null);
  const [rating, setRating] = useState(null);
  const [search, setSearch] = useState('');
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (rating) params.set('rating', rating);
    if (search.trim()) params.set('search', search.trim());
    get(`/feedback/factory?${params}`).then((result) => {
      if (!active) return;
      setData(result);
      setError('');
      setSelectedId((current) => result.feedback.some((item) => String(item.id) === current)
        ? current : result.feedback[0] ? String(result.feedback[0].id) : null);
    }).catch((requestError) => { if (active) setError(requestError.message || 'Feedback gagal dimuat.'); });
    return () => { active = false; };
  }, [status, rating, search, revision]);

  useEffect(() => {
    const stream = new EventSource('/api/stream');
    const refresh = () => setRevision((value) => value + 1);
    stream.addEventListener('FEEDBACK_UPDATED', refresh);
    return () => stream.close();
  }, []);

  const items = data?.feedback || [];
  const summary = data?.summary || {};
  const selected = items.find((item) => String(item.id) === selectedId);

  async function review(nextStatus) {
    if (!selected) return;
    setBusy(true);
    try {
      await patch(`/feedback/factory/${selected.id}/review`, { status: nextStatus });
      setNotice(nextStatus === 'REVIEWED' ? 'Feedback ditandai sudah ditinjau.' : 'Feedback masuk daftar tindak lanjut.');
      setRevision((value) => value + 1);
      window.clearTimeout(window.__feedbackToast);
      window.__feedbackToast = window.setTimeout(() => setNotice(''), 2800);
    } catch (requestError) { setError(requestError.message || 'Status feedback gagal diperbarui.'); }
    finally { setBusy(false); }
  }

  function chooseFilter(itemStatus, itemRating) {
    setStatus(itemStatus);
    setRating(itemRating);
  }

  const average = Number(summary.average_rating || 0);
  const smoothRate = Number(summary.smooth_rate || 0);

  return <main className="factory-app feedback-app">
    <header className="dash-topbar feedback-topbar">
      <a className="dash-brand" href="#factory" aria-label="JalurStok"><span className="dash-brand-mark"><Icon name="grid" size={14}/></span><span>JalurStok</span><span className="role-tag">Pabrik</span></a>
      <nav className="dash-nav" aria-label="Navigasi utama">{[['Ringkasan','/factory'],['Peta Toko','/factory/map'],['Buat Batch & QR','/factory/batches'],['Jadwalkan Kirim','/factory/schedule'],['Riwayat','/factory/history'],['Feedback','/factory/feedback']].map(([label,path])=><button key={path} className={path==='/factory/feedback'?'dash-nav-item selected':'dash-nav-item'} onClick={()=>onNavigate(path)}>{label}</button>)}</nav>
      <div className="dash-actions"><button className="circle-action" aria-label="Cari feedback" onClick={()=>document.querySelector('.feedback-search input')?.focus()}><Icon name="search" size={14}/></button><button className="circle-action" aria-label="Laporan tindak lanjut" onClick={()=>chooseFilter('FOLLOW_UP', null)}><Icon name="alert" size={14}/></button><button className="avatar" aria-label="Keluar" title="Keluar" onClick={onLogout}>{(user?.full_name || 'P').trim()[0]?.toUpperCase()}</button></div>
    </header>
    <section className="feedback-heading"><div><h1>Feedback &amp; Penilaian Barang</h1><p>Ulasan kualitas, kemasan, suhu, dan kecepatan laku barang dari toko pengecer serta grosir mitra.</p></div><div className="feedback-actions"><span className="feedback-average"><Icon name="star" size={12}/>{average.toFixed(1)} / 5,0 Rata-rata</span><button onClick={()=>onNavigate('/factory/receipts')}><Icon name="alert" size={13}/> Cek Laporan Penerima</button><span className="feedback-source-note"><Icon name="package" size={13}/> Penilaian dikirim dari akun toko</span></div></section>
    <section className="feedback-metrics">
      <article><div><span>Rating Rata-rata Barang</span><i className="feedback-metric-icon amber"><Icon name="star" size={14}/></i></div><strong>{average.toFixed(1)} <small>Dari {summary.total || 0} ulasan toko</small></strong></article>
      <article><div><span>Kepuasan Kemasan &amp; Suhu</span><i className="feedback-metric-icon green"><Icon name="check" size={14}/></i></div><strong>{smoothRate.toLocaleString('id-ID')}% <small>{summary.total || 0} penilaian tercatat</small></strong></article>
      <article><div><span>Perlu Tindak Lanjut</span><i className="feedback-metric-icon red"><Icon name="alert" size={14}/></i></div><strong>{summary.follow_up || 0} Ulasan <small>untuk dicek tim pabrik</small></strong></article>
    </section>
    <section className="feedback-layout">
      <article className="feedback-list-panel"><div className="feedback-list-toolbar"><div className="feedback-filter-pills">{filters.map(([label,itemStatus,itemRating])=><button key={label} className={status===itemStatus&&rating===itemRating?'active':''} onClick={()=>chooseFilter(itemStatus,itemRating)}>{label}</button>)}</div><label className="feedback-search"><Icon name="search" size={14}/><input placeholder="Cari produk, toko, atau batch…" value={search} onChange={(event)=>setSearch(event.target.value)} aria-label="Cari produk toko atau batch"/></label></div>
        {error&&<p className="feedback-error" role="alert">{error}</p>}
        <div className="feedback-list">{items.map((item)=> <button key={item.id} className={`feedback-item ${String(item.id)===selectedId?'selected':''}`} onClick={()=>setSelectedId(String(item.id))}><span className={`feedback-badge ${item.status==='FOLLOW_UP'?'follow-up':item.status==='REVIEWED'?'reviewed':'new'}`}><Icon name={item.status==='FOLLOW_UP'?'alert':item.status==='REVIEWED'?'check':'star'} size={14}/></span><span className="feedback-item-copy"><span><b>{item.product_name}</b><small>{item.batch_code || 'Tanpa kode batch'}</small></span><p>“{item.comment}”</p><small>{item.store_name} · {item.full_name || 'Toko mitra'}</small></span><span className="feedback-item-meta"><small>{timeLabel(item.created_at)} WIB</small><i className={item.status==='FOLLOW_UP'?'follow-up':item.status==='REVIEWED'?'reviewed':''}>{stars(item.rating)} · {item.status==='FOLLOW_UP'?'Tindak Lanjut':item.status==='REVIEWED'?'Ditinjau':'Baru'}</i></span></button>)}{!items.length&&<div className="feedback-empty">{error||'Belum ada penilaian untuk filter ini.'}</div>}</div>
      </article>
      <aside className="feedback-detail-panel"><div className="feedback-product-score"><span>Skor Penilaian per Barang</span>{(data?.products || []).map((product)=><button key={product.product_name} onClick={()=>{setSearch(product.product_name);setStatus(null);setRating(null);}}><span>{product.product_name}</span><b>{Number(product.rating).toFixed(1)} ★</b><i><em style={{width:`${Number(product.rating)/5*100}%`}}/></i></button>)}{!data?.products?.length&&<p>Skor produk akan muncul setelah toko mengirim penilaian.</p>}</div>
        {selected?<><div className="feedback-detail-title"><span>Detail Ulasan Terpilih</span><i className={selected.status==='FOLLOW_UP'?'follow-up':selected.status==='REVIEWED'?'verified':''}>{selected.status==='FOLLOW_UP'?'Tindak Lanjut':selected.status==='REVIEWED'?'Sudah Ditinjau':'Menunggu Ditinjau'}</i></div><h2>{selected.product_name}</h2><p className="feedback-store-line">{selected.store_name} — {selected.full_name || 'Toko Mitra'}{selected.batch_code?` · ${selected.batch_code}`:''}</p><div className="feedback-rating-grid"><span>Kemasan <b>{selected.packaging_rating}/5</b></span><span>Suhu <b>{selected.temperature_rating}/5</b></span><span>Kualitas <b>{selected.freshness_rating}/5</b></span><span>Laku <b>{speedLabel[selected.sales_speed]}</b></span></div><blockquote>{selected.comment}</blockquote>{selected.review_note&&<p className="feedback-review-note">Catatan pabrik: {selected.review_note}</p>}{selected.status!=='REVIEWED'&&<div className="feedback-detail-actions"><button className="feedback-follow-button" disabled={busy||selected.status==='FOLLOW_UP'} onClick={()=>review('FOLLOW_UP')}><Icon name="clock" size={13}/>{selected.status==='FOLLOW_UP'?'Sedang Ditindaklanjuti':'Tindak Lanjut'}</button><button className="feedback-review-button" disabled={busy} onClick={()=>review('REVIEWED')}><Icon name="check" size={13}/>{busy?'Menyimpan…':'Tandai Sudah Ditinjau'}</button></div>}{selected.status==='REVIEWED'&&<p className="feedback-reviewed-note"><Icon name="check" size={13}/> Sudah ditinjau tim pabrik</p>}</>:<div className="feedback-empty detail-empty">Pilih ulasan untuk melihat rincian.</div>}
      </aside>
    </section>
    {notice&&<div className="feedback-toast" role="status">{notice}</div>}
    <FactoryMobileNav path="/factory/feedback" onNavigate={onNavigate}/>
  </main>;
}
