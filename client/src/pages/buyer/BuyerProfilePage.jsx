import { useEffect, useState } from 'react';
import { get, patch } from '../../api.js';
import BuyerAccountShell from './BuyerAccountShell.jsx';
import '../../assets/css/BuyerApp.css';

const emptyProfile = { name: '', email: '', phone: '', address: '', homeLat: null, homeLon: null };

export default function BuyerProfilePage({ onNavigate, onLogout, user }) {
  const [profile, setProfile] = useState(emptyProfile);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    get('/buyer/profile').then(({ profile: data }) => { if (active) setProfile(data); })
      .catch((reason) => { if (active) setError(reason.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  function change(key, value) { setProfile((current) => ({ ...current, [key]: value })); setMessage(''); }
  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const { profile: saved } = await patch('/buyer/profile', profile);
      setProfile(saved);
      setMessage('Perubahan profil tersimpan.');
    } catch (reason) {
      setError(reason.message || 'Profil belum dapat disimpan.');
    } finally {
      setSaving(false);
    }
  }
  const name = profile.name || user?.full_name || 'Pembeli';
  return <BuyerAccountShell title="Profil Saya" onNavigate={onNavigate} onLogout={onLogout} user={user}>
    <div className="account-identity"><span>{name.slice(0, 1).toUpperCase()}</span><div><b>{name}</b><small>Akun Pembeli</small></div><em>● Aktif</em></div>
    {loading ? <p className="buyer-empty-state">Memuat profil…</p> : <form className="profile-form" onSubmit={save}>
      <label>Nama Lengkap<div><span>♙</span><input value={profile.name} onChange={(event) => change('name', event.target.value)} required minLength="2" maxLength="120"/></div></label>
      <label>Email<div><span>✉</span><input type="email" value={profile.email} onChange={(event) => change('email', event.target.value)} required maxLength="200"/></div></label>
      <label>Nomor WhatsApp<div><span>⌕</span><input type="tel" value={profile.phone} onChange={(event) => change('phone', event.target.value)} maxLength="32"/></div></label>
      <label>Alamat Domisili<div><span>⌖</span><input value={profile.address} onChange={(event) => change('address', event.target.value)} maxLength="300"/></div></label>
      <button className="account-save" disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan Perubahan'}</button>
      {message && <small className="account-saved" role="status">{message}</small>}
      {error && <small className="buyer-inline-error" role="alert">{error}</small>}
    </form>}
  </BuyerAccountShell>;
}
