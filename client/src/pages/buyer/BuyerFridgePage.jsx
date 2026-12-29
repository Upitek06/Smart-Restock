import { useEffect, useMemo, useState } from 'react';
import { get, patch } from '../../api.js';
import { BuyerIcon } from './BuyerUi.jsx';
import BuyerBottomNav from './BuyerBottomNav.jsx';
import BuyerDesktopSidebar from './BuyerDesktopSidebar.jsx';
import '../../assets/css/BuyerApp.css';

const statusLabel = (bottle) => bottle.status !== 'ACTIVE' ? (bottle.status === 'CONSUMED' ? 'Diminum' : 'Dibuang') : bottle.daysLeft < 0 ? 'Lewat' : bottle.daysLeft <= 1 ? 'Segera' : 'Segar';
const statusTone = (bottle) => bottle.status !== 'ACTIVE' ? 'done' : bottle.daysLeft < 0 ? 'expired' : bottle.daysLeft <= 1 ? 'soon' : 'fresh';
const dateLabel = (value) => new Date(`${value}T12:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

export default function BuyerFridgePage({ onNavigate, onLogout, user }) {
  const [bottles, setBottles] = useState([]);
  const [filter, setFilter] = useState('Semua');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState('');
  async function loadBottles() {
    setLoading(true);
    try {
      const data = await get('/buyer/fridge');
      setBottles(data.bottles);
      setError('');
    } catch (reason) {
      setError(reason.message || 'Kulkas belum dapat dimuat.');
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { loadBottles(); }, []);

  const active = bottles.filter((bottle) => bottle.status === 'ACTIVE');
  const counts = {
    all: active.length,
    fresh: active.filter((bottle) => bottle.daysLeft > 1).length,
    soon: active.filter((bottle) => bottle.daysLeft >= 0 && bottle.daysLeft <= 1).length,
    expired: active.filter((bottle) => bottle.daysLeft < 0).length,
    fridge: active.filter((bottle) => bottle.location === 'KULKAS').length,
    freezer: active.filter((bottle) => bottle.location === 'FREEZER').length,
  };
  const tabs = [
    ['Semua', counts.all], ['Segar', counts.fresh], ['Segera', counts.soon], ['Lewat', counts.expired], ['Riwayat', bottles.length - active.length],
  ];
  const visible = useMemo(() => bottles.filter((bottle) => {
    if (filter === 'Semua') return bottle.status === 'ACTIVE';
    if (filter === 'Riwayat') return bottle.status !== 'ACTIVE';
    if (filter === 'Segar') return bottle.status === 'ACTIVE' && bottle.daysLeft > 1;
    if (filter === 'Segera') return bottle.status === 'ACTIVE' && bottle.daysLeft >= 0 && bottle.daysLeft <= 1;
    return bottle.status === 'ACTIVE' && bottle.daysLeft < 0;
  }), [bottles, filter]);

  async function updateBottle(bottle, status) {
    setSavingId(bottle.id);
    try {
      const data = await patch(`/buyer/fridge/${bottle.id}`, { status });
      setBottles((current) => current.map((item) => item.id === bottle.id ? data.bottle : item));
      setError('');
    } catch (reason) {
      setError(reason.message || 'Perubahan belum tersimpan.');
    } finally {
      setSavingId('');
    }
  }

  return <main className="buyer-app-page buyer-fridge-page">
    <BuyerDesktopSidebar active="fridge" onNavigate={onNavigate} onLogout={onLogout} user={user}/>
    <div className="buyer-desktop-content">
      <header className="buyer-desktop-topbar"><div><h1>Kulkas & Riwayat</h1><p>Pantau batas konsumsi dari batch yang sudah dipindai</p></div><button onClick={() => onNavigate('/buyer/notifications')}><BuyerIcon name="clock" size={12}/> Preferensi pengingat</button></header>
      <div className="fridge-layout">
        <section className="fridge-main-column">
          <div className="fridge-summary-card"><span><BuyerIcon name="milk" size={15}/></span><div><b>{counts.all} Botol Tersimpan</b><small>{counts.fridge} di Kulkas · {counts.freezer} di Freezer</small><p>Urutkan botol berdasarkan tanggal baik sampai.</p></div><button onClick={() => onNavigate('/buyer/scan')}><BuyerIcon name="spark" size={11}/> Tambah Botol</button></div>
          <div className="fridge-filter-tabs">{tabs.map(([label, count]) => <button key={label} className={filter === label ? 'active' : ''} onClick={() => setFilter(label)}>{label} ({count})</button>)}</div>
          {error && <p className="buyer-page-error" role="alert">{error}</p>}
          {loading && <p className="buyer-empty-state">Memuat botol…</p>}
          {!loading && !error && visible.length === 0 && <p className="buyer-empty-state">Belum ada botol untuk bagian ini.</p>}
          <div className="fridge-bottle-list">{visible.map((bottle) => <article className={`fridge-bottle-card ${statusTone(bottle)}`} key={bottle.id}><span className="fridge-bottle-icon"><BuyerIcon name="milk" size={13}/></span><div className="fridge-bottle-detail"><b>{bottle.name}</b><small>Batch {bottle.batchCode} · Baik s/d {dateLabel(bottle.expiredAt)}</small><div className="fridge-progress"><i style={{ width: `${Math.max(0, Math.min(100, (bottle.daysLeft + 1) * 20))}%` }}/></div></div><div className="fridge-bottle-status"><span>{bottle.location === 'FREEZER' ? 'Freezer' : 'Kulkas'}</span><em>{statusLabel(bottle)}</em></div>{bottle.status === 'ACTIVE' && <button className="bottle-consumed-button" type="button" disabled={savingId === bottle.id} onClick={() => updateBottle(bottle, 'CONSUMED')}>{savingId === bottle.id ? 'Menyimpan…' : 'Sudah diminum'}</button>}</article>)}</div>
        </section>
        <aside className="fridge-side-column">
          <section className="fridge-side-card"><h2>Prioritas Konsumsi</h2>{active.slice().sort((a, b) => a.daysLeft - b.daysLeft).slice(0, 3).map((bottle) => <article key={bottle.id}><i className={statusTone(bottle)}/><span><b>{bottle.daysLeft < 0 ? 'Lewat tanggal' : bottle.daysLeft === 0 ? 'Hari ini' : `${bottle.daysLeft} hari lagi`}</b><small>{bottle.name}</small></span></article>)}{active.length === 0 && <p>Belum ada botol aktif.</p>}</section>
          <section className="fridge-side-card"><h2>Panduan Penyimpanan</h2><p>Ikuti petunjuk pada kemasan. Simpan susu dingin pada suhu yang disarankan produsen.</p></section>
          <section className="fridge-side-card fridge-completed"><h2>Riwayat Botol</h2>{bottles.filter((bottle) => bottle.status !== 'ACTIVE').slice(0, 4).map((bottle) => <div key={bottle.id}><b>{bottle.name}</b><small>{statusLabel(bottle)} · Batch {bottle.batchCode}</small><span>✓</span></div>)}{bottles.every((bottle) => bottle.status === 'ACTIVE') && <p>Botol yang sudah diminum akan muncul di sini.</p>}</section>
        </aside>
      </div>
    </div>
    <BuyerBottomNav active="fridge" onNavigate={onNavigate}/>
  </main>;
}
