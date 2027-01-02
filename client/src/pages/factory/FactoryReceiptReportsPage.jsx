import { useEffect, useState } from 'react';
import { get, patch } from '../../api.js';
import '../../assets/css/FactoryDashboard.css';
import '../../assets/css/FactoryReceiptReportsPage.css';
import FactoryMobileNav from '../../components/FactoryMobileNav.jsx';

const filters = [['Semua', 'all'], ['Ada Selisih', 'discrepancy'], ['Cocok Penuh', 'complete']];
const statusLabels = {
  NONE: 'Cocok penuh', OPEN: 'Butuh cek', ACKNOWLEDGED: 'Disahkan',
  RETURN_REQUESTED: 'Retur diajukan', RETURN_PROCESSING: 'Retur diproses', RESOLVED: 'Selesai',
};
const dateLabel = value => value ? new Date(value).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';

function Icon({ name, size = 15 }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></>,
    alert: <><path d="M12 8v5m0 3h.01"/><path d="m10.3 3.9-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.1l-8-14a2 2 0 0 0-3.4 0Z"/></>,
    check: <><circle cx="12" cy="12" r="9"/><path d="m7 12 3 3 7-7"/></>,
    box: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="M3 8v9l9 5 9-5V8M12 13v9"/></>,
    return: <><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-2"/></>,
    image: <><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function receiptState(report) {
  const missing = Number(report.missing_qty);
  const damaged = Number(report.damaged_qty);
  if (missing > 0 && damaged > 0) return `Selisih ${missing} · Rusak ${damaged}`;
  if (missing > 0) return `Selisih ${missing} unit`;
  if (damaged > 0) return `Rusak ${damaged} unit`;
  if (report.report_status !== 'NONE') return statusLabels[report.report_status] || 'Butuh cek';
  return `Cocok ${report.received_qty}/${report.sent_qty}`;
}

const hasIssue = report => Number(report.missing_qty) > 0 || Number(report.damaged_qty) > 0 || report.report_status !== 'NONE';
const differenceLabel = report => [
  Number(report.missing_qty) > 0 ? `-${report.missing_qty} unit` : '',
  Number(report.damaged_qty) > 0 ? `${report.damaged_qty} rusak` : '',
].filter(Boolean).join(' · ') || '0 unit';

export default function FactoryReceiptReportsPage({ onNavigate, onLogout, user }) {
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ filter });
    if (search.trim()) params.set('search', search.trim());
    get(`/shipments/reports?${params}`).then(result => {
      if (!active) return;
      setData(result);
      setError('');
      const defaultReport = result.reports.find(report => ['OPEN', 'RETURN_REQUESTED'].includes(report.report_status)) || result.reports[0];
      setSelectedId(current => result.reports.some(report => String(report.id) === current)
        ? current : defaultReport ? String(defaultReport.id) : null);
    }).catch(requestError => { if (active) setError(requestError.message || 'Laporan penerima gagal dimuat.'); });
    return () => { active = false; };
  }, [filter, search, revision]);

  useEffect(() => {
    const stream = new EventSource('/api/stream');
    const refresh = () => setRevision(value => value + 1);
    stream.addEventListener('SHIPMENT_REPORT_UPDATED', refresh);
    stream.addEventListener('TRACEABILITY_UPDATED', refresh);
    return () => stream.close();
  }, []);

  const reports = data?.reports || [];
  const summary = data?.summary || {};
  const selected = reports.find(report => String(report.id) === selectedId);

  async function updateReport(action) {
    if (!selected || busy) return;
    setBusy(true);
    try {
      await patch(`/shipments/${selected.id}/report`, { action });
      const message = action === 'ACKNOWLEDGE' ? 'Laporan penerima disahkan.' : action === 'PROCESS_RETURN' ? 'Pengajuan retur masuk proses.' : 'Laporan ditandai selesai.';
      setNotice(message);
      setRevision(value => value + 1);
      window.clearTimeout(window.__receiptReportToast);
      window.__receiptReportToast = window.setTimeout(() => setNotice(''), 2800);
    } catch (requestError) { setError(requestError.message || 'Status laporan gagal diperbarui.'); }
    finally { setBusy(false); }
  }

  const needsReview = selected && ['OPEN', 'ACKNOWLEDGED', 'RETURN_REQUESTED'].includes(selected.report_status);
  const evidenceIsLink = selected?.evidence_ref?.startsWith('http://') || selected?.evidence_ref?.startsWith('https://');

  return <main className="factory-app receipt-reports-app">
    <header className="dash-topbar receipt-reports-topbar">
      <a className="dash-brand" href="#factory" aria-label="JalurStok"><span className="dash-brand-mark"><Icon name="grid" size={14}/></span><span>JalurStok</span><span className="role-tag">Pabrik</span></a>
      <nav className="dash-nav" aria-label="Navigasi utama">{[['Ringkasan','/factory'],['Peta Toko','/factory/map'],['Buat Batch & QR','/factory/batches'],['Jadwalkan Kirim','/factory/schedule'],['Riwayat','/factory/history'],['Feedback','/factory/feedback']].map(([label,path])=><button key={path} className={path==='/factory/feedback'?'dash-nav-item selected':'dash-nav-item'} onClick={()=>onNavigate(path)}>{label}</button>)}</nav>
      <div className="dash-actions"><button className="circle-action" aria-label="Cari laporan" onClick={()=>document.querySelector('.receipt-report-search input')?.focus()}><Icon name="search" size={14}/></button><button className="circle-action" aria-label="Laporan selisih" onClick={()=>setFilter('discrepancy')}><Icon name="alert" size={14}/></button><button className="avatar" aria-label="Keluar" title="Keluar" onClick={onLogout}>{(user?.full_name || 'P').trim()[0]?.toUpperCase()}</button></div>
    </header>
    <section className="receipt-report-heading"><div><h1>Cek Laporan Penerima</h1><p>Verifikasi bukti terima barang, kecocokan hasil pindai QR dengan surat jalan, serta catatan kondisi dari toko dan grosir.</p></div><button className="receipt-return-top" disabled={!needsReview || busy} onClick={()=>updateReport('PROCESS_RETURN')}><Icon name="return" size={13}/> Ajukan Pengembalian</button></section>
    <section className="receipt-report-metrics">
      <article><div><span>Laporan Masuk</span><i className="blue"><Icon name="box" size={13}/></i></div><strong>{summary.total || 0} Kiriman <small>7 hari terakhir</small></strong></article>
      <article><div><span>Sesuai Surat Jalan</span><i className="green"><Icon name="check" size={13}/></i></div><strong>{summary.matched || 0} Laporan <small>{summary.total ? (Number(summary.matched) / Number(summary.total) * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 }) : '0'}% cocok penuh</small></strong></article>
      <article><div><span>Ada Selisih / Rusak</span><i className="amber"><Icon name="alert" size={13}/></i></div><strong>{summary.discrepancies || 0} Laporan <small>Siap dicek / retur</small></strong></article>
    </section>
    <section className="receipt-report-layout">
      <article className="receipt-report-list-panel"><div className="receipt-report-toolbar"><div className="receipt-report-filters">{filters.map(([label, value])=><button key={value} className={filter===value?'active':''} onClick={()=>setFilter(value)}>{label}</button>)}</div><label className="receipt-report-search"><Icon name="search" size={14}/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Cari surat jalan, toko, atau batch" aria-label="Cari laporan penerima"/></label></div>
        {error&&<p className="receipt-report-error" role="alert">{error}</p>}
        <div className="receipt-report-list">{reports.map(report=><button key={report.id} className={`receipt-report-row ${String(report.id)===selectedId?'selected':''}`} onClick={()=>setSelectedId(String(report.id))}><span className={`receipt-report-symbol ${hasIssue(report)?'warning':'good'}`}><Icon name={hasIssue(report)?'alert':'check'} size={14}/></span><span className="receipt-report-row-copy"><span><b>{report.store_name}</b><small>{report.report_code}</small></span><p>Surat jalan {report.sent_qty} unit · hasil pindai {report.received_qty} unit{Number(report.damaged_qty)>0?` · ${report.damaged_qty} rusak`:''}</p><small>{report.product_name} · {report.batch_code}{report.receiver_note?' · Catatan penerima':''}</small></span><span className="receipt-report-row-meta"><small>{dateLabel(report.received_at)} WIB</small><i className={hasIssue(report)?'warning':'good'}>{receiptState(report)}</i></span></button>)}{!reports.length&&<div className="receipt-report-empty">{error||'Belum ada laporan penerimaan dalam 7 hari terakhir.'}</div>}</div>
      </article>
      <aside className="receipt-report-detail">{selected?<><div className="receipt-detail-top"><div><span>DETAIL LAPORAN PENERIMA</span><b>{statusLabels[selected.report_status] || 'Butuh cek'}</b></div><i className={selected.report_status==='NONE'?'good':''}>{selected.report_status==='NONE'?'Cocok Penuh':statusLabels[selected.report_status]}</i></div><h2>{selected.report_code}</h2><p className="receipt-detail-store">{selected.store_name} — {selected.product_name}<br/><small>{selected.batch_code} · Diterima {dateLabel(selected.received_at)} WIB</small></p><div className="receipt-quantity-grid"><span>Surat Jalan <b>{selected.sent_qty} unit</b></span><span>Hasil Pindai <b>{selected.received_qty} unit</b></span><span>Selisih <b className={hasIssue(selected)?'warning':''}>{differenceLabel(selected)}</b></span></div><div className="receipt-note-card"><span>Catatan Penerima</span><p>{selected.receiver_note || 'Tidak ada catatan kerusakan atau selisih.'}</p>{selected.evidence_ref&&(evidenceIsLink?<a href={selected.evidence_ref} target="_blank" rel="noreferrer"><Icon name="image" size={12}/> Lihat bukti terlampir</a>:<small><Icon name="image" size={12}/> Bukti terlampir: {selected.evidence_ref}</small>)}</div>{selected.report_action_note&&<p className="receipt-action-note">Catatan proses: {selected.report_action_note}</p>}{needsReview&&<div className="receipt-detail-actions"><button className="receipt-return-button" disabled={busy} onClick={()=>updateReport('PROCESS_RETURN')}><Icon name="return" size={13}/>{busy?'Memproses…':'Proses Pengajuan Retur'}</button><button className="receipt-approve-button" disabled={busy||selected.report_status!=='OPEN'} onClick={()=>updateReport('ACKNOWLEDGE')}><Icon name="check" size={13}/> Sahkan Laporan Penerima</button></div>}{selected.report_status==='RETURN_PROCESSING'&&<button className="receipt-approve-button receipt-resolve-button" disabled={busy} onClick={()=>updateReport('RESOLVE')}><Icon name="check" size={13}/> Tandai Retur Selesai</button>}</>:<div className="receipt-report-empty">Pilih laporan penerima untuk melihat detail.</div>}</aside>
    </section>
    {notice&&<div className="receipt-report-toast" role="status">{notice}</div>}
    <FactoryMobileNav path="/factory/receipts" activePath="/factory/feedback" onNavigate={onNavigate}/>
  </main>;
}
