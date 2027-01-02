import { useEffect, useState } from 'react';
import { patch } from '../../api.js';
import { SellerIcon } from '../../components/SellerUi.jsx';
import '../../assets/css/SellerPages.css';
import '../../assets/css/SellerProfilePage.css';

function toProfile(user) {
  return { owner: user?.full_name || '', phone: user?.phone || '', shop: user?.store_name || '', address: user?.store_address || '', hours: user?.opening_hours || '', supplier: user?.supplier || '' };
}

export default function SellerProfilePage({ onNavigate, onLogout, user, onUserUpdate }) {
  const [profile, setProfile] = useState(() => toProfile(user));
  const [draft, setDraft] = useState(() => toProfile(user));
  const [editing, setEditing] = useState(false);
  const [reminders, setReminders] = useState(user?.notification_preferences?.expiry ?? true);
  const [notice, setNotice] = useState('');
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const next = toProfile(user);
    setProfile(next);
    setDraft(next);
    setReminders(user?.notification_preferences?.expiry ?? true);
  }, [user]);
  function startEditing() { setDraft(profile); setEditing(true); }
  function updateDraft(key, value) { setDraft(current => ({ ...current, [key]: value })); }

  async function saveProfile(event) {
    event.preventDefault(); setBusy(true);
    try {
      const { user: updated } = await patch('/account/profile', {
        full_name: draft.owner, phone: draft.phone, store_name: draft.shop,
        store_address: draft.address, opening_hours: draft.hours, supplier: draft.supplier,
      });
      onUserUpdate?.(updated); setProfile(toProfile(updated)); setEditing(false); setNotice('Informasi profil tersimpan.');
    } catch (error) { setNotice(error.message || 'Profil gagal disimpan.'); }
    finally { setBusy(false); }
  }

  async function toggleReminders() {
    const next = !reminders; setReminders(next);
    try { const result = await patch('/account/preferences', { ...(user?.notification_preferences || { fridge: true, nearby: false }), expiry: next }); onUserUpdate?.(result.user); }
    catch (error) { setReminders(!next); setNotice(error.message || 'Preferensi gagal disimpan.'); }
  }

  async function changePassword(event) {
    event.preventDefault(); setBusy(true);
    try {
      await patch('/account/password', { current_password: currentPassword, new_password: newPassword });
      setCurrentPassword(''); setNewPassword(''); setPasswordOpen(false); setNotice('Kata sandi berhasil diperbarui.');
    } catch (error) { setNotice(error.message || 'Kata sandi gagal diperbarui.'); }
    finally { setBusy(false); }
  }

  return <main className="seller-page seller-profile-page">
    <header className="seller-profile-topbar"><button className="seller-profile-back" type="button" onClick={() => onNavigate('/seller')}><SellerIcon name="arrow" size={13}/> Kembali</button><span>Warung Segar</span></header>
    <h1 className="seller-profile-title">Profil &amp; Warung</h1>
    <section className="seller-owner-card"><span className="seller-owner-avatar">{(profile.owner||'T').split(/\s+/).slice(0,2).map(word=>word[0]).join('').toUpperCase()}</span><div className="seller-owner-details"><div><b>{profile.owner || 'Pemilik toko'}</b><span className="seller-owner-badge">Pemilik</span></div><small>{profile.phone}</small></div><button className="seller-edit-button" type="button" onClick={startEditing}><SellerIcon name="profile" size={11}/> Ubah</button></section>
    <section className="seller-shop-info-card"><header><b>Informasi Warung</b><span><i/> Tersimpan</span></header><dl><div><dt>Nama warung</dt><dd>{profile.shop || '—'}</dd></div><div><dt>Alamat</dt><dd>{profile.address || 'Belum diisi'}</dd></div><div><dt>Jam buka</dt><dd>{profile.hours || 'Belum diisi'}</dd></div><div><dt>Pemasok utama</dt><dd>{profile.supplier || 'Belum diisi'}</dd></div></dl></section>
    <section className="seller-profile-settings" aria-label="Pengaturan akun"><div className="seller-profile-setting seller-reminder-setting"><span className="seller-setting-icon reminder-icon"><SellerIcon name="warning" size={14}/></span><span className="seller-setting-copy"><b>Pengingat kedaluwarsa</b><small>Peringatan stok sebelum batas minum</small></span><button type="button" className={`seller-toggle ${reminders?'on':''}`} role="switch" aria-checked={reminders} aria-label="Pengingat kedaluwarsa" onClick={toggleReminders}><i/></button></div><button className="seller-profile-setting" type="button" onClick={()=>setPasswordOpen(value=>!value)}><span className="seller-setting-icon password-icon"><SellerIcon name="lock" size={14}/></span><span className="seller-setting-copy"><b>Ubah kata sandi</b><small>Perlu kata sandi saat ini</small></span><SellerIcon name="arrow" size={13}/></button>{passwordOpen&&<form className="password-change" onSubmit={changePassword}><input type="password" placeholder="Kata sandi saat ini" value={currentPassword} onChange={event=>setCurrentPassword(event.target.value)} required/><input type="password" placeholder="Kata sandi baru (min. 8 karakter)" minLength="8" value={newPassword} onChange={event=>setNewPassword(event.target.value)} required/><button className="account-save" disabled={busy}>{busy?'Menyimpan…':'Simpan Kata Sandi'}</button></form>}</section>
    <button className="seller-profile-logout" type="button" onClick={onLogout}><SellerIcon name="arrow" size={13}/> Keluar dari akun</button>
    {notice&&<div className="seller-profile-toast" role="status">{notice}</div>}
    {editing&&<div className="seller-edit-backdrop" role="presentation" onMouseDown={event=>{if(event.target===event.currentTarget)setEditing(false);}}><form className="seller-edit-dialog" role="dialog" aria-modal="true" aria-labelledby="seller-edit-title" onSubmit={saveProfile}><header><div><h2 id="seller-edit-title">Ubah profil warung</h2><p>Data ini disimpan di database akun.</p></div><button type="button" aria-label="Tutup" onClick={()=>setEditing(false)}><SellerIcon name="close" size={15}/></button></header>{[['owner','Nama pemilik'],['phone','Nomor HP'],['shop','Nama warung'],['address','Alamat'],['hours','Jam buka'],['supplier','Pemasok utama']].map(([key,label])=><label className="seller-edit-field" key={key}>{label}<input value={draft[key]} onChange={event=>updateDraft(key,event.target.value)} required={key==='owner'||key==='shop'}/></label>)}<div className="seller-edit-actions"><button type="button" onClick={()=>setEditing(false)}>Batal</button><button type="submit" disabled={busy}>{busy?'Menyimpan…':'Simpan perubahan'}</button></div></form></div>}
  </main>;
}
