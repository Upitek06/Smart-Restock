import { useEffect, useState } from 'react';
import { get, patch } from '../../api.js';
import { BuyerIcon } from './BuyerUi.jsx';
import BuyerBottomNav from './BuyerBottomNav.jsx';
import BuyerDesktopSidebar from './BuyerDesktopSidebar.jsx';
import '../../assets/css/BuyerApp.css';

const groups = [
  { title: 'AKUN', rows: [['person','Profil Saya','Nama, nomor WhatsApp, dan alamat','/buyer/profile'],['lock','Kulkas & Riwayat Botol','Botol yang kamu simpan','/buyer/fridge'],['store','Warung Sekitar','Cari warung berdasarkan lokasi','/buyer/nearby']] },
  { title: 'PREFERENSI & KEAMANAN', rows: [['spark','Pemberitahuan','Atur pengingat kulkas dan info stok','/buyer/notifications'],['shield','Keamanan Akun','Kata sandi dan perangkat','/buyer/security']] },
  { title: 'INFORMASI', rows: [['chat','Pusat Bantuan','Panduan pindai QR dan penyimpanan','/buyer/help'],['spark','Tentang SegarTrack','Informasi aplikasi','/buyer/about']] },
];
const emptyProfile = { name: '', email: '', phone: '', address: '', homeLat: null, homeLon: null };

export default function BuyerSettingsPage({ onNavigate, onLogout, user }) {
  const [profile, setProfile] = useState(emptyProfile);
  const [prefs, setPrefs] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    Promise.all([get('/buyer/profile'), get('/buyer/notifications')]).then(([profileData, prefsData]) => {
      if (!active) return;
      setProfile(profileData.profile);
      setPrefs(prefsData.preferences);
    }).catch((reason) => { if (active) setError(reason.message); });
    return () => { active = false; };
  }, []);
  function change(key, value) { setProfile((current) => ({ ...current, [key]: value })); setSaved(false); }
  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSaved(false);
    try {
      const result = await patch('/buyer/profile', profile);
      setProfile(result.profile);
      setSaved(true);
    } catch (reason) { setError(reason.message || 'Profil belum dapat disimpan.'); }
    finally { setSaving(false); }
  }
  const name = profile.name || user?.full_name || 'Pembeli';
  return <main className="buyer-app-page settings-page">
    <BuyerDesktopSidebar active="settings" onNavigate={onNavigate} onLogout={onLogout} user={{ ...user, full_name: name, address: profile.address }}/>
    <div className="buyer-desktop-content buyer-settings-desktop">
      <header className="buyer-desktop-topbar"><div><h1>Pengaturan & Profil</h1><p>Kelola data akun dan preferensi pembeli</p></div></header>
      <section className="settings-overview-card"><div className="settings-overview-user"><span>{name.slice(0, 1).toUpperCase()}</span><div><b>{name} <em>● Akun Aktif</em></b><small>{profile.email || user?.email} · {profile.address || 'Alamat belum diatur'}</small></div></div><div className="settings-overview-stat"><small>Botol Dipindai</small><b>Lihat Kulkas</b></div><div className="settings-overview-stat"><small>Preferensi</small><b>{prefs ? 'Tersimpan' : 'Memuat…'}</b></div></section>
      <nav className="settings-tabs"><button className="active"><BuyerIcon name="person" size={10}/> Profil Saya</button><button onClick={() => onNavigate('/buyer/notifications')}><BuyerIcon name="clock" size={10}/> Pemberitahuan</button><button onClick={() => onNavigate('/buyer/security')}><BuyerIcon name="shield" size={10}/> Keamanan Akun</button><button onClick={() => onNavigate('/buyer/help')}><BuyerIcon name="chat" size={10}/> Pusat Bantuan</button><button onClick={() => onNavigate('/buyer/about')}><BuyerIcon name="leaf" size={10}/> Tentang SegarTrack</button></nav>
      <div className="settings-desktop-grid">
        <form className="settings-profile-form" onSubmit={save}><h2>Informasi Pribadi</h2><p>Alamat dapat dipakai untuk mengurutkan warung terdekat.</p><div className="settings-form-fields">
          {[
            ['name','Nama Lengkap',profile.name],['email','Email',profile.email],['phone','Nomor WhatsApp',profile.phone],['address','Alamat Domisili',profile.address],
          ].map(([key,label,value]) => <label key={key}>{label}<div><input type={key === 'email' ? 'email' : key === 'phone' ? 'tel' : 'text'} value={value || ''} onChange={(event) => change(key, event.target.value)} required={key === 'name' || key === 'email'} maxLength={key === 'email' ? 200 : key === 'address' ? 300 : key === 'phone' ? 32 : 120}/></div></label>)}
        </div><button className="account-save" disabled={saving}><BuyerIcon name="check" size={10}/>{saving ? 'Menyimpan…' : 'Simpan Perubahan'}</button>{saved && <small className="account-saved" role="status">Perubahan profil tersimpan.</small>}{error && <small className="buyer-inline-error" role="alert">{error}</small>}</form>
        <aside className="settings-desktop-side"><section className="settings-quick-card"><h2>Preferensi Pemberitahuan</h2><button onClick={() => onNavigate('/buyer/notifications')}><div><b>Pengingat kulkas</b><small>Atur di halaman pemberitahuan</small></div><strong>{prefs?.fridgeDaily ? 'Aktif' : 'Nonaktif'}</strong></button><button onClick={() => onNavigate('/buyer/notifications')}><div><b>Pengingat tanggal</b><small>Atur di halaman pemberitahuan</small></div><strong>{prefs?.expirationReminder ? 'Aktif' : 'Nonaktif'}</strong></button></section><section className="settings-device-card"><h2>Keamanan Akun</h2><button onClick={() => onNavigate('/buyer/security')}><span>Ubah kata sandi</span><b>Kelola</b></button></section></aside>
      </div>
    </div>
    <div className="buyer-mobile-settings">
      <header className="settings-top"><button onClick={() => onNavigate('/buyer')}>‹</button><b>Pengaturan</b></header>
      <button className="settings-profile" onClick={() => onNavigate('/buyer/profile')}><span>{name.slice(0, 1).toUpperCase()}</span><div><b>{name}</b><small>{profile.email || user?.email}</small></div><i>›</i></button>
      {groups.map((group) => <section className="settings-group" key={group.title}><h2>{group.title}</h2>{group.rows.map(([icon,title,description,path]) => <button className="settings-row" key={title} onClick={() => onNavigate(path)}><span className={`setting-icon ${icon}`}><BuyerIcon name={icon} size={13}/></span><div><b>{title}</b><small>{description}</small></div><i>›</i></button>)}</section>)}
      {error && <p className="buyer-page-error" role="alert">{error}</p>}
      <button className="logout-button" onClick={onLogout}>↪ Keluar Akun</button>
    </div>
    <BuyerBottomNav active="settings" onNavigate={onNavigate}/>
  </main>;
}
