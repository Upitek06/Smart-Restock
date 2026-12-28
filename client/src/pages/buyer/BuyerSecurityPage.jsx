import { useState } from 'react';
import { patch } from '../../api.js';
import BuyerAccountShell from './BuyerAccountShell.jsx';
import BuyerAccountRow from './BuyerAccountRow.jsx';
import '../../assets/css/BuyerApp.css';

export default function BuyerSecurityPage({ onNavigate }) {
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function save(event) {
    event.preventDefault(); setBusy(true); setMessage('');
    try { await patch('/account/password', { current_password: current, new_password: next }); setCurrent(''); setNext(''); setOpen(false); setMessage('Kata sandi berhasil diperbarui.'); }
    catch (error) { setMessage(error.message || 'Kata sandi gagal diperbarui.'); }
    finally { setBusy(false); }
  }
  return <BuyerAccountShell title="Keamanan Akun" subtitle="Kata sandi akun" onNavigate={onNavigate}>
    <section className="account-detail-card security-card">
      <BuyerAccountRow icon="lock" title="Ubah Kata Sandi" detail="Masukkan kata sandi saat ini" right="Ubah" onClick={() => setOpen(value => !value)}/>
      {open&&<form className="password-change" onSubmit={save}><input type="password" placeholder="Kata sandi saat ini" value={current} onChange={event=>setCurrent(event.target.value)} required/><input type="password" placeholder="Kata sandi baru (min. 8 karakter)" minLength="8" value={next} onChange={event=>setNext(event.target.value)} required/><button className="account-save" disabled={busy}>{busy?'Menyimpan…':'Simpan Kata Sandi'}</button></form>}
      {message&&<p className="about-feedback" role="status">{message}</p>}
    </section>
  </BuyerAccountShell>;
}
