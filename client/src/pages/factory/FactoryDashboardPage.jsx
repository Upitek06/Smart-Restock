import { useEffect, useMemo, useState } from 'react';
import { get, patch, post } from '../../api.js';
import '../../assets/css/FactoryDashboard.css';

const toneFor = (status) => status === 'MERAH_KRITIS' || status === 'MERAH_OVERSTOCK_NEAR_EXP' ? 'critical'
  : status === 'KUNING_MENIPIS' || status === 'ABU_PERLU_VERIFIKASI' ? 'warning' : 'safe';
const labelFor = (status) => status === 'MERAH_KRITIS' ? 'Kritis' : status === 'MERAH_OVERSTOCK_NEAR_EXP' ? 'Overstok' : status === 'KUNING_MENIPIS' ? 'Menipis' : status === 'ABU_TUTUP_TERJADWAL' ? 'Tutup' : status === 'ABU_PERLU_VERIFIKASI' ? 'Perlu dicek' : 'Aman';

function Glyph({ name, size = 16 }) {
  const p = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></>, bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>, qr: <><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM19 14h2v2h-2zM19 19h2v2h-2zM17 19v2"/></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>, pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
    map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z"/><path d="M9 3v15m6-12v15"/></>,
    truck: <><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z"/><circle cx="7.5" cy="18" r="1.5"/><circle cx="17.5" cy="18" r="1.5"/></>,
    package: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="M3 8v9l9 5 9-5V8M12 13v9M7.5 5.5l9 5"/></>,
    chevron: <path d="m9 18 6-6-6-6"/>, plus: <path d="M12 5v14M5 12h14"/>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{p[name]}</svg>;
}

export default function FactoryDashboardPage({ onNavigate, onLogout, user }) {
  const [filter, setFilter] = useState('Semua');
  const [toast, setToast] = useState('');
  const [stores, setStores] = useState([]);
  const [batches, setBatches] = useState([]);
  const [orders, setOrders] = useState([]);
  const [proposals, setProposals] = useState([]);
  const [transfers, setTransfers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function refresh() {
    try {
      const [mapData, batchData, orderData, briefData, proposalData, logData, transferData] = await Promise.all([
        get('/map/stores'), get('/batches'), get('/restock-orders'), get('/brief/daily'), get('/proposals'), get('/agent/logs'), get('/redistributions'),
      ]);
      setStores(mapData.stores.map(store => ({
        ...store, tone: toneFor(store.status_pin), status: labelFor(store.status_pin),
        place: store.address || `${Number(store.lat).toFixed(3)}, ${Number(store.lon).toFixed(3)}`,
        stock: `${store.free_stock} botol`, action: store.status_pin === 'MERAH_KRITIS' ? 'Kirim stok' : 'Buat kiriman',
      })));
      setBatches(batchData.batches);
      setOrders(orderData.orders.filter(order => order.status === 'REQUESTED'));
      setProposals(proposalData.proposals);
      setTransfers(transferData.redistributions);
      setLogs(logData.logs);
      setSummary(briefData);
      setError('');
    } catch (requestError) { setError(requestError.message || 'Data pabrik gagal dimuat.'); }
  }

  useEffect(() => {
    refresh();
    const stream = new EventSource('/api/stream');
    stream.addEventListener('MAP_PIN_UPDATED', refresh);
    stream.addEventListener('PROPOSALS_CHANGED', refresh);
    return () => stream.close();
  }, []);
  const counts = useMemo(() => ({ critical: stores.filter(s => s.tone === 'critical').length, warning: stores.filter(s => s.tone === 'warning').length, safe: stores.filter(s => s.tone === 'safe').length }), [stores]);
  const visibleStores = useMemo(() => filter.startsWith('Kritis') ? stores.filter(s => s.tone === 'critical') : filter.startsWith('Menipis') ? stores.filter(s => s.tone === 'warning') : stores, [filter, stores]);
  const warehouse = batches.reduce((sum, batch) => sum + Math.max(0, batch.total_qty - batch.shipped_qty), 0);

  function announce(message) {
    setToast(message);
    window.clearTimeout(window.__dashboardToast);
    window.__dashboardToast = window.setTimeout(() => setToast(''), 2800);
  }

  async function sendToStore(store) {
    const batch = batches.find(item => item.total_qty > item.shipped_qty);
    if (!batch) return announce('Belum ada stok batch yang bisa dikirim. Buat batch terlebih dahulu.');
    const qty = Math.min(batch.total_qty - batch.shipped_qty, Math.max(1, Math.ceil(Number(store.burn_rate || 1) * 7)));
    setBusy(true);
    try {
      await post('/shipments', { batch_id: batch.id, store_id: store.id, qty });
      announce(`Kiriman ${qty} unit dibuat untuk ${store.name}.`);
      await refresh();
    } catch (requestError) { announce(requestError.message || 'Kiriman gagal dibuat.'); }
    finally { setBusy(false); }
  }

  async function decideOrder(orderId, status) {
    try {
      await patch(`/restock-orders/${orderId}`, { status });
      await refresh();
      announce(status === 'APPROVED' ? 'Pesanan restok disetujui.' : 'Pesanan restok ditolak.');
    } catch (requestError) { announce(requestError.message || 'Status pesanan gagal diperbarui.'); }
  }

  async function decideProposal(id, decision) {
    try { await post(`/proposals/${id}/decision`, { decision }); await refresh(); announce(decision === 'APPROVED' ? 'Usulan transfer disetujui.' : 'Usulan transfer ditolak.'); }
    catch (requestError) { announce(requestError.message || 'Usulan gagal diperbarui.'); }
  }

  async function cancelTransfer(id) {
    try { await post(`/redistributions/${id}/cancel`, {}); await refresh(); announce('Transfer dibatalkan.'); }
    catch (requestError) { announce(requestError.message || 'Transfer gagal dibatalkan.'); }
  }

  async function recompute() {
    try { const result = await post('/admin/recompute', {}); await refresh(); announce(`Status ${result.updated} toko dihitung ulang.`); }
    catch (requestError) { announce(requestError.message || 'Hitung ulang gagal.'); }
  }

  return <main className="factory-app">
    <header className="dash-topbar">
      <a className="dash-brand" href="#dashboard" aria-label="JalurStok"><span className="dash-brand-mark"><Glyph name="grid" size={14}/></span><span>JalurStok</span><span className="role-tag">Pabrik</span></a>
      <nav className="dash-nav" aria-label="Navigasi utama">
        {['Ringkasan', 'Peta Toko', 'Buat Batch & QR', 'Jadwalkan Kirim'].map((item, i) => <button key={item} className={i === 0 ? 'dash-nav-item selected' : 'dash-nav-item'} onClick={() => { if (i === 1) onNavigate('/factory/map'); else if (i === 2) onNavigate('/factory/batches'); else if (i === 3) onNavigate('/factory/schedule'); else onNavigate('/factory'); }}>{item}{i === 1 && <span className="nav-count">{counts.critical}</span>}</button>)}
      </nav>
      <div className="dash-actions"><button className="circle-action" aria-label="Cari toko" onClick={() => onNavigate('/factory/map')}><Glyph name="search" size={15}/></button><button className="circle-action notification-action" aria-label="Permintaan menunggu" onClick={() => announce(`${orders.length} pesanan restok dan ${proposals.length} usulan transfer menunggu.`)}><Glyph name="bell" size={15}/><i/></button><button className="avatar" aria-label="Keluar" title="Keluar" onClick={onLogout}>{user?.full_name?.slice(0,1)||'P'}</button></div>
    </header>

    <section className="dash-heading"><div><h1>Ringkasan Stok Toko</h1><p>{summary?.text || error || 'Status toko dari database.'}</p></div><div className="heading-actions"><button className="date-button" onClick={recompute}><Glyph name="calendar" size={14}/> Hitung Ulang</button><button className="dark-button" onClick={() => onNavigate('/factory/batches')}><Glyph name="qr" size={14}/> Batch QR</button></div></section>

    <section className="overview-grid">
      <article className="metric-card"><div className="metric-top"><span>Kebutuhan Pasokan Aktif</span><span>Stok Gudang Pabrik</span></div><div className="metric-main"><strong>{counts.critical + counts.warning} Toko</strong><span className="due-pill desktop-due">{summary?.pending_proposals ?? 0} Usulan Menunggu</span><span className="due-pill mobile-due">{counts.critical} Kritis</span><strong className="warehouse-amount">{warehouse} Unit</strong></div><div className="stock-meter"><i/><i/><i/></div><div className="legend-grid"><div><span className="legend-dot critical-dot"/><span>Stok Kritis</span><b>{counts.critical} Toko</b></div><div><span className="legend-dot warning-dot"/><span>Menipis</span><b>{counts.warning} Toko</b></div><div><span className="legend-dot safe-dot"/><span>Stok Aman</span><b>{counts.safe} Toko</b></div></div></article>
      <article className="priority-card"><div className="priority-top"><span>↗&nbsp; Rute Prioritas</span><small>{batches[0]?.batch_code || 'Belum ada batch'}</small></div><strong>{counts.critical} Toko Kritis</strong><p>{batches.length ? `${warehouse} unit tersedia dari ${batches.length} batch.` : 'Buat batch produksi sebelum membuat kiriman.'}</p><button onClick={() => onNavigate('/factory/map')}>Buka Peta Rute Toko <Glyph name="arrow" size={15}/></button></article>
    </section>

    <section className="dashboard-columns">
      <article className="panel store-panel"><div className="panel-heading"><div><h2>Daftar Toko</h2><p>{error || 'Status dan stok diperbarui dari database.'}</p></div><div className="filter-pills">{[`Semua (${stores.length})`, `Kritis (${counts.critical})`, `Menipis (${counts.warning})`].map(x => <button key={x} className={filter.split(' (')[0] === x.split(' (')[0] ? 'filter-pill active' : 'filter-pill'} onClick={() => setFilter(x)}>{x}</button>)}</div></div><div className="store-table-wrap"><table className="store-table"><thead><tr><th>Toko & Wilayah</th><th>Sisa Stok</th><th>Status</th><th>Aksi Pabrik</th></tr></thead><tbody>{visibleStores.map(s => <tr key={s.id}><td><b>{s.name}</b><small>{s.place}</small></td><td>{s.stock}</td><td><span className={`status-badge ${s.tone}`}><i/> {s.status}</span></td><td><button className="row-action" disabled={busy || s.tone === 'safe'} onClick={() => sendToStore(s)}>{s.tone === 'safe' ? 'Aman' : s.action}</button></td></tr>)}{!visibleStores.length&&<tr><td colSpan="4">{error || 'Belum ada data toko.'}</td></tr>}</tbody></table></div></article>

      <div className="right-stack"><article className="panel map-panel"><div className="panel-heading compact"><div><h2>Peta Status Toko</h2><p>{stores.length} toko dari database</p></div><button className="panel-link" onClick={() => onNavigate('/factory/map')}>Perbesar</button></div><div className="map-canvas"><svg className="route-svg" viewBox="0 0 520 170" preserveAspectRatio="none" aria-label="Ringkasan status toko"><path className="road road-main" d="M38 133 C110 105 126 84 197 101 S301 133 370 82 S445 49 494 32"/><path className="road road-side" d="M92 18 C144 63 195 43 232 87 S300 119 329 157"/>{stores.slice(0,5).map((store,index)=><circle key={store.id} cx={100+index*78} cy={100-(index%2)*40} r="7" className={`map-pin ${store.tone==='critical'?'pin-critical':store.tone==='warning'?'pin-warning':'pin-safe'}`}/>)}</svg><span className="map-label factory-label">Pabrik</span><span className="map-label label-one">{stores[0]?.name||'—'}</span><span className="map-label label-two">{stores[1]?.name||'—'}</span><span className="map-label label-three">{stores[2]?.name||'—'}</span></div></article>

      <article className="panel batch-panel"><div className="panel-heading compact"><div><h2>Batch QR Siap Kirim</h2></div><button className="panel-link" onClick={() => onNavigate('/factory/batches')}>Kelola</button></div>{batches.slice(0, 3).map(batch=><div className="batch-row" key={batch.id}><div><b>{batch.batch_code}</b><small>{batch.total_qty - batch.shipped_qty} dari {batch.total_qty} unit · {batch.product}</small></div><span className={`batch-status ${batch.shipped_qty ? 'blue' : 'green'}`}>{batch.shipped_qty} dikirim</span></div>)}{!batches.length&&<p className="batch-row">Belum ada batch.</p>}</article></div>
    </section>
    <section className="dashboard-columns"><article className="panel store-panel"><div className="panel-heading"><div><h2>Pesanan Restok Warung</h2><p>Permintaan yang menunggu keputusan pabrik.</p></div></div><div className="store-table-wrap"><table className="store-table"><thead><tr><th>Warung</th><th>Jumlah</th><th>Dibuat</th><th>Aksi</th></tr></thead><tbody>{orders.map(order=><tr key={order.id}><td><b>{order.store_name}</b><small>{order.full_name}</small></td><td>{order.total_crates} unit</td><td>{new Date(order.created_at).toLocaleDateString('id-ID')}</td><td><button className="row-action" onClick={()=>decideOrder(order.id,'APPROVED')}>Setujui</button> <button className="row-action" onClick={()=>decideOrder(order.id,'REJECTED')}>Tolak</button></td></tr>)}{!orders.length&&<tr><td colSpan="4">Tidak ada pesanan menunggu.</td></tr>}</tbody></table></div></article></section>
    <section className="dashboard-columns"><article className="panel store-panel"><div className="panel-heading"><div><h2>Usulan Redistribusi</h2><p>Keputusan usulan antar toko dari agent.</p></div></div><div className="store-table-wrap"><table className="store-table"><thead><tr><th>Dari → Ke</th><th>Batch / Jumlah</th><th>Alasan</th><th>Aksi</th></tr></thead><tbody>{proposals.map(item=><tr key={item.id}><td><b>{item.from.name} → {item.to.name}</b></td><td>{item.batch_code} · {item.qty} unit</td><td>{item.reason}</td><td><button className="row-action" onClick={()=>decideProposal(item.id,'APPROVED')}>Setujui</button> <button className="row-action" onClick={()=>decideProposal(item.id,'REJECTED')}>Tolak</button></td></tr>)}{!proposals.length&&<tr><td colSpan="4">Tidak ada usulan menunggu.</td></tr>}</tbody></table></div></article></section>
    <section className="dashboard-columns"><article className="panel store-panel"><div className="panel-heading"><div><h2>Transfer Antar Warung</h2><p>Transfer yang sudah disetujui atau sedang dikirim.</p></div></div><div className="store-table-wrap"><table className="store-table"><thead><tr><th>Dari → Ke</th><th>Batch</th><th>Jumlah</th><th>Status</th><th>Aksi</th></tr></thead><tbody>{transfers.map(item=><tr key={item.id}><td><b>{item.from.name} → {item.to.name}</b></td><td>{item.batch_code}</td><td>{item.qty}</td><td>{item.status}</td><td>{['PROPOSED','APPROVED'].includes(item.status)&&<button className="row-action" onClick={()=>cancelTransfer(item.id)}>Batalkan</button>}</td></tr>)}{!transfers.length&&<tr><td colSpan="5">Belum ada transfer aktif.</td></tr>}</tbody></table></div></article></section>
    <section className="dashboard-columns"><article className="panel store-panel"><div className="panel-heading"><div><h2>Aktivitas Agent</h2><p>Keputusan dan pemicu rekomendasi terbaru.</p></div></div><div className="store-table-wrap"><table className="store-table"><thead><tr><th>Waktu</th><th>Pemicu</th><th>Hasil</th><th>Mode</th></tr></thead><tbody>{logs.slice(0,8).map(log=><tr key={log.id}><td>{new Date(log.created_at).toLocaleString('id-ID')}</td><td>{log.trigger_event}</td><td>{log.decision||'Menunggu keputusan'}</td><td>{log.used_fallback?'Aturan':'AI'}</td></tr>)}{!logs.length&&<tr><td colSpan="4">Belum ada aktivitas agent.</td></tr>}</tbody></table></div></article></section>
    <nav className="mobile-factory-nav" aria-label="Navigasi pabrik">
      <button className="active" onClick={() => onNavigate('/factory')}><Glyph name="grid" size={17}/><span>Ringkas</span></button>
      <button onClick={() => onNavigate('/factory/map')}><Glyph name="map" size={17}/><span>Peta <i>{counts.critical}</i></span></button>
      <button onClick={() => onNavigate('/factory/batches')}><Glyph name="qr" size={17}/><span>Batch QR</span></button>
      <button onClick={() => onNavigate('/factory/schedule')}><Glyph name="truck" size={17}/><span>Jadwal</span></button>
    </nav>
    {toast && <div className="dash-toast" role="status">{toast}</div>}
  </main>;
}
