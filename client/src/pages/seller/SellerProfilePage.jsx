import { useState } from 'react';
import { SellerIcon } from '../../components/SellerUi.jsx';
import '../../assets/css/SellerPages.css';
import '../../assets/css/SellerProfilePage.css';

const initialProfile = {
  owner: 'Bu Sari',
  phone: '0812-3456-7890',
  shop: 'Warung Bu Sari',
  address: 'Jl. Melati No. 14, Bandung',
  hours: '06.00 – 21.00 WIB',
  supplier: 'Koperasi Susu Segar',
};

export default function SellerProfilePage({ onNavigate, onLogout }) {
  const [profile, setProfile] = useState(initialProfile);
  const [draft, setDraft] = useState(initialProfile);
  const [editing, setEditing] = useState(false);
  const [reminders, setReminders] = useState(true);
  const [notice, setNotice] = useState('');

  function startEditing() {
    setDraft(profile);
    setEditing(true);
  }

  function updateDraft(key, value) {
    setDraft(current => ({ ...current, [key]: value }));
  }

  function saveProfile(event) {
    event.preventDefault();
    setProfile(draft);
    setEditing(false);
    setNotice('Informasi profil berhasil disimpan.');
    window.clearTimeout(window.__sellerProfileNotice);
    window.__sellerProfileNotice = window.setTimeout(() => setNotice(''), 2400);
  }

  return <main className="seller-page seller-profile-page">
    <header className="seller-profile-topbar">
      <button className="seller-profile-back" type="button" onClick={() => onNavigate('/seller')}><SellerIcon name="arrow" size={13}/> Kembali</button>
      <span>Warung Segar</span>
    </header>
    <h1 className="seller-profile-title">Profil &amp; Warung</h1>

    <section className="seller-owner-card">
      <span className="seller-owner-avatar">BS</span>
      <div className="seller-owner-details"><div><b>{profile.owner}</b><span className="seller-owner-badge">Pemilik</span></div><small>{profile.phone}</small></div>
      <button className="seller-edit-button" type="button" onClick={startEditing}><SellerIcon name="profile" size={11}/> Ubah</button>
    </section>

    <section className="seller-shop-info-card">
      <header><b>Informasi Warung</b><span><i/> Terverifikasi</span></header>
      <dl>
        <div><dt>Nama warung</dt><dd>{profile.shop}</dd></div>
        <div><dt>Alamat</dt><dd>{profile.address}</dd></div>
        <div><dt>Jam buka</dt><dd>{profile.hours}</dd></div>
        <div><dt>Pemasok utama</dt><dd>{profile.supplier}</dd></div>
      </dl>
    </section>

    <section className="seller-profile-settings" aria-label="Pengaturan akun">
      <div className="seller-profile-setting seller-reminder-setting">
        <span className="seller-setting-icon reminder-icon"><SellerIcon name="warning" size={14}/></span>
        <span className="seller-setting-copy"><b>Pengingat kedaluwarsa</b><small>Peringatan stok 2 hari sebelum habis</small></span>
        <button type="button" className={`seller-toggle ${reminders ? 'on' : ''}`} role="switch" aria-checked={reminders} aria-label="Pengingat kedaluwarsa" onClick={() => setReminders(value => !value)}><i/></button>
      </div>
      <button className="seller-profile-setting" type="button" onClick={() => { setNotice('Ada 2 akun kasir tersimpan di perangkat ini.'); window.clearTimeout(window.__sellerProfileNotice); window.__sellerProfileNotice = window.setTimeout(() => setNotice(''), 2400); }}>
        <span className="seller-setting-icon cashier-icon"><SellerIcon name="profile" size={14}/></span>
        <span className="seller-setting-copy"><b>Ganti akun kasir</b><small>2 akun kasir tersimpan di perangkat</small></span>
        <SellerIcon name="arrow" size={13}/>
      </button>
      <button className="seller-profile-setting" type="button" onClick={() => onNavigate('/seller/forgot-password')}>
        <span className="seller-setting-icon password-icon"><SellerIcon name="lock" size={14}/></span>
        <span className="seller-setting-copy"><b>Ubah kata sandi</b><small>Terakhir diperbarui 1 bulan lalu</small></span>
        <SellerIcon name="arrow" size={13}/>
      </button>
    </section>

    <button className="seller-profile-logout" type="button" onClick={onLogout}><SellerIcon name="arrow" size={13}/> Keluar dari akun</button>
    {notice && <div className="seller-profile-toast" role="status">{notice}</div>}

    {editing && <div className="seller-edit-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setEditing(false); }}>
      <form className="seller-edit-dialog" role="dialog" aria-modal="true" aria-labelledby="seller-edit-title" onSubmit={saveProfile}>
        <header><div><h2 id="seller-edit-title">Ubah profil warung</h2><p>Perbarui informasi pemilik dan toko.</p></div><button type="button" aria-label="Tutup" onClick={() => setEditing(false)}><SellerIcon name="close" size={15}/></button></header>
        {[['owner', 'Nama pemilik'], ['phone', 'Nomor HP'], ['shop', 'Nama warung'], ['address', 'Alamat'], ['hours', 'Jam buka'], ['supplier', 'Pemasok utama']].map(([key, label]) => <label className="seller-edit-field" key={key}>{label}<input value={draft[key]} onChange={event => updateDraft(key, event.target.value)} required/></label>)}
        <div className="seller-edit-actions"><button type="button" onClick={() => setEditing(false)}>Batal</button><button type="submit">Simpan perubahan</button></div>
      </form>
    </div>}
  </main>;
}
