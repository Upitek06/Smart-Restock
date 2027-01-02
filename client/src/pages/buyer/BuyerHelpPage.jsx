import { useState } from 'react';
import BuyerAccountShell from './BuyerAccountShell.jsx';
import '../../assets/css/BuyerApp.css';

export default function BuyerHelpPage({ onNavigate, onLogout, user }) {
  const [open, setOpen] = useState(false);
  return <BuyerAccountShell title="Pusat Bantuan" subtitle="Panduan Cepat" onNavigate={onNavigate} onLogout={onLogout} user={user}>
    <section className="account-detail-card help-card">
      <button className="help-topic" onClick={() => setOpen(value => !value)}><span className="account-detail-icon">✳</span><span><b>Cara cek kesegaran susu</b><small>Tekan tombol Pindai QR di navigasi bawah lalu arahkan kamera ke stiker QR pada tutup atau label botol.</small></span></button>
      {open&&<p className="help-answer">Pastikan seluruh kode QR masuk ke dalam bingkai. Jika kode sulit terbaca, gunakan tombol Kode Manual di halaman pindai.</p>}
      <div className="help-topic"><span className="account-detail-icon tone-1">◈</span><span><b>Arti warna indikator</b><small><i className="help-pill green">Hijau: Segar / Dekat</i> <i className="help-pill yellow">Kuning: Tengah</i> <i className="help-pill orange">Oranye: Segera / Jauh</i></small></span></div>
      <div className="help-topic"><span className="account-detail-icon tone-2">✣</span><span><b>Suhu kulkas yang disarankan</b><small>Simpan botol susu pasteurisasi pada suhu dingin stabil sekitar 4°C agar kesegarannya terjaga maksimal.</small></span></div>
    </section>
  </BuyerAccountShell>;
}
