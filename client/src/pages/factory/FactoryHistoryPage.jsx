import { useEffect, useMemo, useState } from 'react';
import { get } from '../../api.js';
import '../../assets/css/FactoryHistoryPage.css';

const CATEGORY_FILTERS = [
  ['Semua', null], ['Terbit QR', 'QR'], ['Armada', 'ARMADA'], ['Pindai Toko', 'TOKO'], ['Selisih', 'SELISIH'],
];

const eventVisual = (event) => {
  if (event.kind === 'QR_ISSUED') return ['qr', 'history-qr'];
  if (event.kind === 'SHIPMENT_SENT') return ['truck', 'history-truck'];
  if (event.kind === 'SHIPMENT_RECEIVED') return [event.status === 'PARTIAL' ? 'alert' : 'check', event.status === 'PARTIAL' ? 'history-alert' : 'history-check'];
  if (event.kind === 'RUSAK' || event.kind === 'REKONSILIASI') return ['alert', 'history-alert'];
  if (event.kind.startsWith('TRANSFER')) return ['package', 'history-transfer'];
  return ['check', 'history-check'];
};

function Icon({ name, size = 16 }) {
  const paths = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
    history: <><path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5m4-1v5l3 2"/></>,
    qr: <><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM19 14h2v2h-2zM19 19h2v2h-2zM17 19v2"/></>,
    truck: <><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z"/><circle cx="7.5" cy="18" r="1.5"/><circle cx="17.5" cy="18" r="1.5"/></>,
    check: <><path d="m5 12 4 4L19 6"/><circle cx="12" cy="12" r="9"/></>,
    alert: <><path d="M12 8v5m0 3h.01"/><path d="m10.3 3.9-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.1l-8-14a2 2 0 0 0-3.4 0Z"/></>,
    package: <><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="M3 8v9l9 5 9-5V8M12 13v9"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function dateLabel(value, withTime = false) {
  if (!value) return '—';
  return new Date(value).toLocaleString('id-ID', withTime
    ? { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }
    : { timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric' });
}

function shortStatus(event) {
  if (event.status === 'VERIFIED') return ['Cocok QR', 'good'];
  if (event.status === 'PARTIAL') return ['Butuh cek', 'warning'];
  if (event.kind === 'SHIPMENT_SENT' && event.status === 'SHIPPED') return ['Dalam perjalanan', 'blue'];
  if (event.kind === 'QR_ISSUED') return ['QR Sah', 'good'];
  return ['Tercatat', 'neutral'];
}

export default function FactoryHistoryPage({ onNavigate, onLogout, user }) {
  const [range, setRange] = useState('7d');
  const [category, setCategory] = useState(null);
  const [query, setQuery] = useState('');
  const [payload, setPayload] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ range });
    if (category) params.set('category', category);
    if (query.trim()) params.set('search', query.trim());
    get(`/traceability?${params}`).then((result) => {
      if (!active) return;
      setPayload(result);
      setError('');
      setSelectedId((current) => result.events.some((event) => String(event.batch_id) === current)
        ? current : result.events[0] ? String(result.events[0].batch_id) : null);
    }).catch((requestError) => {
      if (active) setError(requestError.message || 'Riwayat gagal dimuat.');
    });
    return () => { active = false; };
  }, [range, category, query, revision]);

  useEffect(() => {
    const stream = new EventSource('/api/stream');
    const refresh = () => setRevision((current) => current + 1);
    stream.addEventListener('TRACEABILITY_UPDATED', refresh);
    return () => stream.close();
  }, []);

  useEffect(() => {
    let active = true;
    setDetail(null);
    if (selectedId) {
      get(`/traceability/batches/${selectedId}`).then((result) => {
        if (active) setDetail(result);
      }).catch((requestError) => {
        if (active) setError(requestError.message || 'Detail batch gagal dimuat.');
      });
    }
    return () => { active = false; };
  }, [selectedId, revision]);

  const events = payload?.events ?? [];
  const summary = payload?.summary;
  const selectedEvent = useMemo(() => events.find((event) => String(event.batch_id) === selectedId), [events, selectedId]);
  const selectedBatch = detail?.batch;
  const batchHasDiscrepancy = detail?.timeline.some((event) => event.status === 'PARTIAL') ?? false;
  const batchReceiptStatus = batchHasDiscrepancy ? 'Ada selisih'
    : selectedBatch?.verified_count ? 'Terverifikasi'
      : selectedBatch?.shipment_count ? 'Dalam proses' : 'QR terbit';
  const activityLabel = summary?.activities ?? payload?.total ?? 0;
  const verifiedPercent = summary?.verification_rate ?? 0;

  return <main className="factory-app history-app">
    <header className="dash-topbar history-topbar">
      <a className="dash-brand" href="#dashboard" aria-label="JalurStok"><span className="dash-brand-mark"><Icon name="grid" size={15}/></span><span>JalurStok</span><span className="role-tag">Pabrik</span></a>
      <nav className="dash-nav" aria-label="Navigasi utama">
        {[
          ['Ringkasan', '/factory'], ['Peta Toko', '/factory/map'], ['Buat Batch & QR', '/factory/batches'],
          ['Jadwalkan Kirim', '/factory/schedule'], ['Riwayat', '/factory/history'],
        ].map(([label, path]) => <button key={path} className={path === '/factory/history' ? 'dash-nav-item selected' : 'dash-nav-item'} onClick={() => onNavigate(path)}>{label}</button>)}
      </nav>
      <div className="dash-actions"><button className="circle-action" aria-label="Cari aktivitas" onClick={() => document.querySelector('.history-search input')?.focus()}><Icon name="search" size={15}/></button><button className="circle-action notification-action" aria-label="Perlu konfirmasi" title={`${summary?.pending ?? 0} kiriman menunggu konfirmasi`}><Icon name="bell" size={15}/>{Boolean(summary?.pending) && <i/>}</button><button className="avatar" aria-label="Keluar" title="Keluar" onClick={onLogout}>{(user?.full_name || 'P').trim()[0]?.toUpperCase()}</button></div>
    </header>

    <section className="history-heading">
      <div><h1>Riwayat &amp; Jejak Transparan</h1><p>Setiap batch, pengiriman, dan penerimaan QR tercatat dengan waktu dan bukti yang tersimpan dalam sistem.</p></div>
      <div className="history-heading-actions"><span className="history-secure"><Icon name="check" size={14}/> Catatan tersimpan otomatis</span><label className="history-range"><Icon name="calendar" size={14}/><select aria-label="Rentang riwayat" value={range} onChange={(event) => setRange(event.target.value)}><option value="7d">7 Hari Terakhir</option><option value="30d">30 Hari Terakhir</option><option value="all">Semua Waktu</option></select></label></div>
    </section>

    <section className="history-metrics" aria-label="Ringkasan aktivitas">
      <article className="history-metric"><div><span>Total Aktivitas Tercatat</span><i className="metric-icon blue"><Icon name="history" size={15}/></i></div><strong>{activityLabel.toLocaleString('id-ID')} <small>Kejadian</small></strong><p>Batch, pengiriman, dan aktivitas toko</p></article>
      <article className="history-metric"><div><span>Serah Terima Terverifikasi QR</span><i className="metric-icon green"><Icon name="check" size={15}/></i></div><strong>{verifiedPercent.toLocaleString('id-ID')}% <small>{summary?.received ?? 0} dari {summary?.shipments ?? 0} kiriman cocok</small></strong><p>Konfirmasi dari akun toko</p></article>
      <article className="history-metric"><div><span>Selisih Butuh Konfirmasi</span><i className="metric-icon orange"><Icon name="alert" size={15}/></i></div><strong>{summary?.discrepancies ?? 0} <small>Catatan</small></strong><p>{summary?.pending ?? 0} kiriman masih menunggu penerimaan</p></article>
    </section>

    <section className="history-layout">
      <article className="history-feed-panel">
        <div className="history-feed-toolbar">
          <div className="history-filters" role="tablist" aria-label="Filter jenis aktivitas">
            {CATEGORY_FILTERS.map(([label, value]) => <button role="tab" aria-selected={category === value} key={label} className={category === value ? 'history-filter active' : 'history-filter'} onClick={() => setCategory(value)}>{label}{value && <small>{summary?.categories?.[value] ?? 0}</small>}</button>)}
          </div>
          <label className="history-search"><Icon name="search" size={14}/><input aria-label="Cari batch atau toko" placeholder="Cari batch, toko, atau sopir…" value={query} onChange={(event) => setQuery(event.target.value)}/></label>
        </div>
        {error && <p className="history-error" role="alert">{error}</p>}
        <div className="history-events">
          {events.map((event) => {
            const [icon, tone] = eventVisual(event);
            const [status, statusTone] = shortStatus(event);
            const active = String(event.batch_id) === selectedId;
            return <button key={event.id} className={`history-event ${active ? 'selected' : ''}`} onClick={() => setSelectedId(String(event.batch_id))}>
              <span className={`history-event-icon ${tone}`}><Icon name={icon} size={16}/></span>
              <span className="history-event-main"><span className="history-event-title">{event.title}<b>{event.batch_code}</b></span><small>{event.detail}{event.actor_name ? ` · ${event.actor_name}` : ''}</small></span>
              <span className="history-event-meta"><small>{dateLabel(event.happened_at, true)} WIB</small><i className={`event-status ${statusTone}`}>{status}</i></span>
            </button>;
          })}
          {!events.length && <div className="history-empty"><span><Icon name="history" size={20}/></span><b>{error ? 'Data belum tersedia' : 'Belum ada aktivitas di rentang ini'}</b><p>{error || 'Coba rentang waktu lain atau buat batch baru.'}</p></div>}
        </div>
      </article>

      <aside className="history-detail-panel">
        {selectedBatch ? <>
          <div className="history-detail-heading"><div><span>JEJAK BATCH TERPILIH</span><b>{selectedBatch.batch_code}</b></div><span className={`history-verified ${batchHasDiscrepancy ? 'partial' : ''}`}><Icon name={batchHasDiscrepancy ? 'alert' : 'check'} size={12}/>{batchReceiptStatus}</span></div>
          <p className="history-product-line">{selectedBatch.product} · {selectedBatch.total_qty.toLocaleString('id-ID')} Unit</p>
          <div className="history-batch-stats"><span><small>Dikirim</small><b>{selectedBatch.shipped_qty.toLocaleString('id-ID')} unit</b></span><span><small>Diterima QR</small><b>{selectedBatch.received_qty.toLocaleString('id-ID')} unit</b></span></div>
          <div className="history-timeline">
            {detail.timeline.map((event) => {
              const [icon, tone] = eventVisual(event);
              return <div key={event.id} className={`history-stop ${tone}`}><span className="history-stop-icon"><Icon name={icon} size={13}/></span><span><b>{event.title}</b><small>{dateLabel(event.happened_at, true)} WIB · {event.qty.toLocaleString('id-ID')} unit</small></span></div>;
            })}
          </div>
          <div className="history-privacy-note"><Icon name="history" size={14}/><p>Riwayat batch menggabungkan waktu produksi, pengiriman, penerimaan QR, serta perubahan stok yang tercatat.</p></div>
          <button className="history-primary-action" onClick={() => onNavigate('/factory/schedule')}>Buka Jadwal Kirim <Icon name="arrow" size={15}/></button>
        </> : <div className="history-detail-empty"><Icon name="package" size={20}/><b>Pilih aktivitas batch</b><p>Detail perjalanan batch akan tampil di sini.</p></div>}
        {selectedEvent && !selectedBatch && <span className="history-loading-detail">Memuat {selectedEvent.batch_code}…</span>}
      </aside>
    </section>

    <nav className="mobile-factory-nav history-mobile-nav" aria-label="Navigasi pabrik">
      <button onClick={() => onNavigate('/factory')}><Icon name="grid" size={16}/><span>Ringkas</span></button>
      <button onClick={() => onNavigate('/factory/map')}><Icon name="package" size={16}/><span>Peta</span></button>
      <button onClick={() => onNavigate('/factory/batches')}><Icon name="qr" size={16}/><span>Batch QR</span></button>
      <button onClick={() => onNavigate('/factory/schedule')}><Icon name="truck" size={16}/><span>Jadwal</span></button>
      <button className="active" onClick={() => onNavigate('/factory/history')}><Icon name="history" size={16}/><span>Riwayat</span></button>
    </nav>
  </main>;
}
