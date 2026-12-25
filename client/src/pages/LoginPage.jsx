import { useState } from 'react';
import '../assets/css/login.css';

const Icon = ({ name, size = 20, ...props }) => {
  const paths = {
    leaf: <><path d="M20.8 3.2C12.5 2.6 5.3 5.4 4 11.1c-.7 3 1.3 5.5 4.3 5.2 5.7-.5 9.4-6.6 12.5-13.1Z"/><path d="M3 21c2.5-5.7 6.4-8.8 11.4-11.7"/></>,
    arrow: <><path d="M7 17 17 7"/><path d="M7 7h10v10"/></>,
    eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/></>,
    eyeOff: <><path d="m3 3 18 18M10.6 6.2A10.8 10.8 0 0 1 12 6c6.5 0 10 6 10 6a15.6 15.6 0 0 1-3.1 3.6M6.2 6.8C3.5 8.5 2 12 2 12s3.5 6 10 6c1.1 0 2.1-.2 3-.5"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></>,
    factory: <><path d="M3 21V8l6 3V8l6 3V5h6v16H3Z"/><path d="M7 15h2m3 0h2m3 0h2m-12 3h2m3 0h2m3 0h2"/></>,
    store: <><path d="M3 10V5h18v5M4 10v10h16V10"/><path d="M2 10a3 3 0 0 0 5 2.2A3 3 0 0 0 12 12a3 3 0 0 0 5 0 3 3 0 0 0 5-2"/><path d="M9 20v-5h6v5"/></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 5v2"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" {...props}>{paths[name]}</svg>;
};

export default function LoginPage({ onLogin }) {
  const [role, setRole] = useState('factory');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [notice, setNotice] = useState('');

  function handleSubmit(event) {
    event.preventDefault();
    onLogin(role);
  }

  return (
    <main className="login-page">
      <section className="story-panel" aria-label="Tentang JalurStok">
        <div className="story-inner">
          <a className="brand" href="#top" aria-label="JalurStok, beranda">
            <span className="brand-mark"><Icon name="leaf" size={23}/></span>
            <span>JalurStok<span className="brand-dot">.</span></span>
          </a>

          <div className="story-copy">
            <div className="eyebrow"><span className="live-dot"/> RANTAI PASOK LEBIH CERDAS</div>
            <h1>Yang segar,<br/><em>jangan sampai</em><br/>terbuang.</h1>
            <p>Hubungkan pabrik dan toko untuk menjaga pangan segar tetap bergerak ke tempat yang membutuhkannya.</p>
          </div>

          <div className="insight-card">
            <div className="insight-heading"><span className="insight-icon"><Icon name="leaf" size={17}/></span><span>Potensi dampak bulanan</span><span className="insight-arrow"><Icon name="arrow" size={16}/></span></div>
            <div className="insight-value">Rp3,99<span>jt</span><small>hemat</small></div>
            <div className="insight-bottom"><span><span className="mini-dot green"/> Klaster 10 toko</span><span className="insight-line"><i/></span><b>−61%</b></div>
          </div>
          <div className="story-foot"><span><Icon name="shield" size={15}/> Data transparan, keputusan tetap di tangan Anda.</span><span>Dirancang untuk UMKM Indonesia</span></div>
        </div>
        <div className="decor-orbit orbit-one"/><div className="decor-orbit orbit-two"/><div className="decor-leaf leaf-one">✳</div><div className="decor-leaf leaf-two">✳</div>
      </section>

      <section className="form-panel" id="top">
        <div className="mobile-brand brand"><span className="brand-mark"><Icon name="leaf" size={23}/></span><span>JalurStok<span className="brand-dot">.</span></span></div>
        <div className="form-wrap">
          <div className="form-topline"><span>SELAMAT DATANG KEMBALI</span><span className="secure-label"><Icon name="shield" size={15}/> Akses aman</span></div>
          <h2>Masuk ke akunmu</h2>
          <p className="form-subtitle">Lanjutkan mengelola stok segar bersama JalurStok.</p>

          <div className="role-label">MASUK SEBAGAI</div>
          <div className="role-switch" role="tablist" aria-label="Pilih jenis akun">
            <button type="button" role="tab" aria-selected={role === 'factory'} className={role === 'factory' ? 'role-option active' : 'role-option'} onClick={() => { setRole('factory'); setNotice(''); }}>
              <span className="role-icon"><Icon name="factory" size={18}/></span><span><b>Pabrik</b><small>Kelola distribusi</small></span>
            </button>
            <button type="button" role="tab" aria-selected={role === 'seller'} className={role === 'seller' ? 'role-option active' : 'role-option'} onClick={() => { setRole('seller'); setNotice(''); }}>
              <span className="role-icon"><Icon name="store" size={18}/></span><span><b>Penjual</b><small>Kelola toko</small></span>
            </button>
          </div>

          <form onSubmit={handleSubmit}>
            <label className="input-label" htmlFor="email">Email</label>
            <div className="input-shell"><Icon name="mail" size={18}/><input id="email" type="email" autoComplete="email" placeholder="nama@perusahaan.com" value={email} onChange={e => setEmail(e.target.value)} required/></div>

            <div className="password-label-row"><label className="input-label" htmlFor="password">Kata sandi</label><button className="text-button" type="button" onClick={() => setNotice('Hubungi admin organisasi untuk mengatur ulang kata sandi.')}>Lupa kata sandi?</button></div>
            <div className="input-shell"><Icon name="lock" size={18}/><input id="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" placeholder="Masukkan kata sandi" value={password} onChange={e => setPassword(e.target.value)} required minLength={6}/><button className="icon-button" type="button" aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} onClick={() => setShowPassword(v => !v)}><Icon name={showPassword ? 'eyeOff' : 'eye'} size={19}/></button></div>

            <label className="remember-row"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)}/><span className="custom-check"><Icon name="check" size={13}/></span><span>Ingat saya di perangkat ini</span></label>
            <button className="submit-button" type="submit">Masuk ke akun <span aria-hidden="true">→</span></button>
            {notice && <div className="notice" role="status">{notice}</div>}
          </form>
          <div className="signup-line">Belum punya akun? <button className="text-button" type="button" onClick={() => setNotice('Pendaftaran akun dilakukan melalui admin organisasi.')}>Hubungi admin</button></div>
          <div className="form-footer"><span>© 2026 JalurStok</span><span><i/> Sistem beroperasi normal</span></div>
        </div>
      </section>
    </main>
  );
}
