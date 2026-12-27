import { useState } from 'react';
import BuyerAccountShell from './BuyerAccountShell.jsx';
import BuyerAccountRow from './BuyerAccountRow.jsx';
import '../../assets/css/BuyerApp.css';

export default function BuyerSecurityPage({ onNavigate }) {
  const [open, setOpen] = useState('');
  const [saved, setSaved] = useState(false);
  return <BuyerAccountShell title="Keamanan Akun" subtitle="Proteksi & Akses" onNavigate={onNavigate}>
    <section className="account-detail-card security-card">
      <BuyerAccountRow icon="lock" title="Ubah Kata Sandi" detail="Diperbarui 14 hari lalu" onClick={() => setOpen(open === 'password' ? '' : 'password')}/>
      {open === 'password'&&<form className="password-change" onSubmit={event => { event.preventDefault(); setSaved(true); }}><input type="password" placeholder="Kata sandi saat ini" required/><input type="password" placeholder="Kata sandi baru" minLength="8" required/><button className="account-save">Simpan Kata Sandi</button>{saved&&<small className="account-saved">Kata sandi berhasil diperbarui.</small>}</form>}
      <BuyerAccountRow icon="check" title="Verifikasi WhatsApp" detail="+62 812-3456-7890" right="Aktif" onClick={() => setOpen(open === 'whatsapp' ? '' : 'whatsapp')}/>
      {open === 'whatsapp'&&<p className="about-feedback">Nomor WhatsApp kamu sudah terverifikasi.</p>}
      <BuyerAccountRow icon="person" title="Perangkat Terhubung" detail="1 ponsel Android aktif" right="Aman" onClick={() => setOpen(open === 'devices' ? '' : 'devices')}/>
      {open === 'devices'&&<p className="about-feedback">Perangkat ini adalah sesi aktif kamu.</p>}
    </section>
  </BuyerAccountShell>;
}
