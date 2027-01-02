import { useEffect, useState } from 'react';
import { get, patch } from '../../api.js';
import BuyerAccountShell from './BuyerAccountShell.jsx';
import '../../assets/css/BuyerApp.css';

const items = [
  ['♧', 'Pengingat Kulkas Harian', 'Setiap pukul 08.00 WIB', 'fridgeDaily'],
  ['◷', 'Pengingat H-1 Kedaluwarsa', 'Pengingat sebelum tanggal baik sampai', 'expirationReminder'],
  ['⌁', 'Info Stok Warung Terdekat', 'Preferensi kabar stok di sekitar', 'nearbyStock'],
];

export default function BuyerNotificationsPage({ onNavigate, onLogout, user }) {
  const [preferences, setPreferences] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    get('/buyer/notifications').then(({ preferences: data }) => { if (active) setPreferences(data); })
      .catch((reason) => { if (active) setError(reason.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  async function toggle(key) {
    if (!preferences || saving) return;
    const next = { ...preferences, [key]: !preferences[key] };
    setSaving(key);
    setError('');
    try {
      const { preferences: saved } = await patch('/buyer/notifications', next);
      setPreferences(saved);
    } catch (reason) { setError(reason.message || 'Preferensi belum tersimpan.'); }
    finally { setSaving(''); }
  }
  return <BuyerAccountShell title="Pemberitahuan" subtitle="Preferensi pengingat" onNavigate={onNavigate} onLogout={onLogout} user={user}>
    {loading ? <p className="buyer-empty-state">Memuat preferensi…</p> : <section className="account-detail-card">{items.map(([icon,title,detail,key],index) => <div className="notification-row" key={key}><span className={`account-detail-icon tone-${index}`}>{icon}</span><span><b>{title}</b><small>{detail}</small></span><button className={`toggle-switch ${preferences?.[key] ? 'on' : ''}`} aria-label={`${preferences?.[key] ? 'Matikan' : 'Nyalakan'} ${title}`} aria-pressed={Boolean(preferences?.[key])} disabled={Boolean(saving)} onClick={() => toggle(key)}><i/></button></div>)}</section>}
    {error && <p className="buyer-page-error" role="alert">{error}</p>}
    <p className="notification-delivery-note">Pilihan ini tersimpan di akun. Pengiriman notifikasi perlu diaktifkan pada layanan pesan SegarTrack.</p>
  </BuyerAccountShell>;
}
