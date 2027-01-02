import { useState } from 'react';
import { patch } from '../../api.js';
import BuyerAccountShell from './BuyerAccountShell.jsx';
import BuyerAccountRow from './BuyerAccountRow.jsx';
import '../../assets/css/BuyerApp.css';

export default function BuyerSecurityPage({ onNavigate, onLogout, user }) {
  const [open, setOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  async function changePassword(event) {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      await patch('/buyer/password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setMessage('Kata sandi berhasil diperbarui.');
    } catch (reason) { setError(reason.message || 'Kata sandi belum dapat diperbarui.'); }
    finally { setSaving(false); }
  }
  return <BuyerAccountShell title="Keamanan Akun" subtitle="Proteksi & akses" onNavigate={onNavigate} onLogout={onLogout} user={user}>
    <section className="account-detail-card security-card">
      <BuyerAccountRow icon="lock" title="Ubah Kata Sandi" detail="Masukkan kata sandi saat ini untuk mengganti" onClick={() => setOpen((value) => !value)}/>
      {open && <form className="password-change" onSubmit={changePassword}><label>Kata sandi saat ini<input type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} required/></label><label>Kata sandi baru<input type="password" autoComplete="new-password" minLength="8" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} required/></label><button className="account-save" disabled={saving}>{saving ? 'Menyimpan…' : 'Simpan Kata Sandi'}</button>{message && <small className="account-saved" role="status">{message}</small>}{error && <small className="buyer-inline-error" role="alert">{error}</small>}</form>}
      <BuyerAccountRow icon="person" title="Nomor WhatsApp" detail={user?.phone || 'Belum ditambahkan'} right="Belum diverifikasi"/>
      <p className="security-note">Akun memakai kata sandi dan sesi browser. Verifikasi WhatsApp dan pengelolaan banyak perangkat belum disediakan.</p>
    </section>
  </BuyerAccountShell>;
}
