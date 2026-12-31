import { useState } from 'react';
import '../assets/css/FactoryLoginPage.css';

function Icon({ name, size = 16 }) {
  const icons = {
    brand: <><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M8 8h8v8H8zM8 12h8M12 8v8"/></>,
    back: <><path d="M19 12H5m7 7-7-7 7-7"/></>,
    eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/></>,
    arrow: <><path d="M5 12h14m-7-7 7 7-7 7"/></>,
    spark: <><path d="m12 3 1.7 4.8L18.5 9.5l-4.8 1.7L12 16l-1.7-4.8L5.5 9.5l4.8-1.7L12 3Z"/><path d="M18.5 15.5 19.2 17l1.5.7-1.5.7-.7 1.5-.7-1.5-1.5-.7 1.5-.7.7-1.5Z"/></>,
    apple: <path fill="currentColor" stroke="none" d="M16.7 12.8c0-2.1 1.7-3.1 1.8-3.2-1-1.5-2.6-1.7-3.2-1.7-1.4-.1-2.7.8-3.4.8-.7 0-1.8-.8-3-.8-1.5 0-2.9.9-3.7 2.2-1.6 2.7-.4 6.7 1.1 8.9.7 1.1 1.5 2.2 2.6 2.1 1-.1 1.4-.7 2.7-.7s1.7.7 2.8.7c1.2 0 1.9-1 2.5-2.1.8-1.2 1.1-2.4 1.1-2.5 0 0-2.3-.9-2.3-3.7ZM14.5 6.5c.6-.7 1-1.6.9-2.5-.8 0-1.8.5-2.4 1.2-.5.6-1 1.5-.9 2.4.9.1 1.8-.4 2.4-1.1Z"/>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>;
}

function WarehouseIllustration() {
  return <svg className="factory-warehouse-art" viewBox="0 0 420 250" role="img" aria-label="Pekerja pabrik memeriksa stok di gudang">
    <defs>
      <linearGradient id="factoryWarehouseBg" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#33465a"/><stop offset="1" stopColor="#1b273c"/></linearGradient>
      <linearGradient id="factoryWorkerShirt" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#5ed2b2"/><stop offset="1" stopColor="#229b8b"/></linearGradient>
      <linearGradient id="factoryBox" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#e3ad78"/><stop offset="1" stopColor="#b87851"/></linearGradient>
    </defs>
    <rect width="420" height="250" rx="22" fill="url(#factoryWarehouseBg)"/>
    <path d="M0 186h420v64H0z" fill="#344255"/>
    <path d="M0 188 420 178v12L0 204z" fill="#536376" opacity=".65"/>
    <path d="M18 30h98v151H18z" fill="#27374b" stroke="#8499aa" strokeWidth="4"/>
    <path d="M18 79h98M18 128h98" stroke="#a1b6c2" strokeWidth="5"/>
    <path d="M30 43h31v29H30zM70 39h34v34H70zM28 91h38v32H28zM76 88h28v36H76zM31 139h28v34H31zM68 138h36v34H68z" fill="#c28b62"/>
    <path d="M35 46h21v5H35zm40-3h23v5H75zM34 95h26v5H34zm47-4h19v5H81z" fill="#e7bb8b" opacity=".8"/>
    <path d="M304 33h95v147h-95z" fill="#26364a" stroke="#7f93a5" strokeWidth="4"/>
    <path d="M304 81h95m-95 49h95" stroke="#9caeb9" strokeWidth="5"/>
    <path d="M316 46h31v28h-31zM357 43h29v31h-29zM316 92h38v32h-38zM364 91h24v33h-24zM318 139h27v33h-27zM355 137h33v35h-33z" fill="#d59a68"/>
    <path d="M319 49h22v5h-22zm42-3h20v5h-20zm-41 50h27v5h-27zm49-2h17v5h-17z" fill="#f0c99d" opacity=".75"/>
    <rect x="130" y="65" width="36" height="76" rx="5" fill="#dfe9ec"/>
    <rect x="135" y="72" width="26" height="49" rx="2" fill="#a7d9d4"/>
    <path d="M143 89h11m-11 8h11m-11 8h7" stroke="#4f8290" strokeWidth="2" strokeLinecap="round"/>
    <circle cx="148" cy="131" r="2" fill="#8698a4"/>
    <path d="M185 166h53l13 72h-33l-13-45-10 45h-32z" fill="#29364b"/>
    <path d="m167 236 33-2 1 10h-45c1-5 5-8 11-8zm56 0 31 1c6 0 9 3 10 7h-40z" fill="#182232"/>
    <path d="M187 97c0-17 12-29 28-29s27 12 27 29v30h-55z" fill="#253248"/>
    <path d="M197 89c2-13 10-20 21-20 12 0 20 8 21 20-8-3-15-8-19-14-4 8-12 13-23 14z" fill="#202533"/>
    <ellipse cx="215" cy="99" rx="19" ry="23" fill="#d89a72"/>
    <path d="M196 91c2-14 11-22 23-22 9 0 17 5 21 15-9-1-16-5-20-10-5 9-13 14-24 17z" fill="#212a3b"/>
    <path d="M207 100h1m14 0h1" stroke="#2b2931" strokeWidth="3" strokeLinecap="round"/>
    <path d="M210 109c3 3 8 3 11 0" stroke="#985e51" strokeWidth="2" strokeLinecap="round"/>
    <path d="M184 128c8-8 16-11 31-11s24 3 32 11l9 48-14 8-9-30-2 29h-36l-3-29-9 30-15-8z" fill="url(#factoryWorkerShirt)"/>
    <path d="m200 121 14 12 14-12-5 31h-18z" fill="#e8f4ec"/>
    <path d="M184 132c-7 5-12 13-14 23l-8 28c-1 5 2 9 7 10 4 1 7-2 9-7l12-32m56-21c8 4 14 10 18 18l13 22c3 5 2 10-2 12-4 2-8 0-11-4l-18-21" fill="none" stroke="#d69470" strokeWidth="10" strokeLinecap="round"/>
    <path d="M256 169h42v54h-42z" fill="#e4ebef" stroke="#b8c7cf" strokeWidth="3"/>
    <rect x="262" y="176" width="30" height="38" rx="3" fill="#86cbc2"/>
    <path d="M268 184h18m-18 7h18m-18 7h12" stroke="#436e7c" strokeWidth="2" strokeLinecap="round"/>
    <rect x="35" y="178" width="62" height="54" rx="4" fill="url(#factoryBox)"/>
    <path d="M35 192h62M66 178v54" stroke="#a56b4b" strokeWidth="3"/>
    <rect x="326" y="179" width="66" height="59" rx="4" fill="url(#factoryBox)"/>
    <path d="M326 195h66m-33-16v59" stroke="#a56b4b" strokeWidth="3"/>
    <rect x="346" y="203" width="18" height="19" rx="2" fill="#f6f2e9"/>
    <path d="M350 207h10m-10 4h10m-10 4h7" stroke="#5f7180" strokeWidth="1.5"/>
    <circle cx="279" cy="52" r="17" fill="#f2cc82" opacity=".14"/>
    <path d="M279 43v18m-9-9h18" stroke="#f2cc82" strokeWidth="2" opacity=".8"/>
  </svg>;
}

export default function FactoryLoginPage({ onNavigate, onLogin }) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [message, setMessage] = useState('');

  function submit(event) {
    event.preventDefault();
    onLogin('factory');
  }

  return <main className="factory-login-page">
    <div className="factory-login-shell">
      <header className="factory-login-brandbar">
        <div className="factory-login-brand"><span><Icon name="brand" size={15}/></span><b>JalurStok</b></div>
      </header>

      <section className="factory-login-card factory-login-split" aria-labelledby="factory-login-title">
        <div className="factory-login-main">
          <div className="factory-login-main-top">
            <button type="button" className="factory-role-back" onClick={() => onNavigate('/login')}><Icon name="back" size={12}/> Peran</button>
          </div>

          <div className="factory-login-intro">
            <h1 id="factory-login-title">Selamat Datang Kembali</h1>
            <p>Masukkan detail akun Anda untuk melanjutkan.</p>
          </div>

          <form className="factory-login-form" onSubmit={submit}>
            <label className="factory-field-label" htmlFor="factory-identifier">Email atau Nomor HP</label>
            <div className="factory-input-wrap"><input id="factory-identifier" type="text" value={identifier} onChange={event => setIdentifier(event.target.value)} placeholder="nama@perusahaan.co.id" autoComplete="username" required/></div>

            <label className="factory-field-label factory-password-label" htmlFor="factory-password">Kata Sandi</label>
            <div className="factory-input-wrap"><input id="factory-password" type={showPassword ? 'text' : 'password'} value={password} onChange={event => setPassword(event.target.value)} placeholder="Masukkan kata sandi" autoComplete="current-password" required minLength={8}/><button type="button" className="factory-password-toggle" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}><Icon name="eye" size={15}/></button></div>

            <div className="factory-login-options"><label><input type="checkbox" checked={remember} onChange={event => setRemember(event.target.checked)}/> Ingat saya</label><button type="button" onClick={() => onNavigate('/forgot-password/factory')}>Lupa kata sandi?</button></div>
            <button className="factory-login-submit" type="submit">Masuk <Icon name="arrow" size={15}/></button>
          </form>

          <div className="factory-social-options">
            <button type="button" onClick={() => setMessage('Login Google belum tersedia untuk akun demo ini.')}><span className="google-mark">G</span> Google</button>
            <button type="button" onClick={() => setMessage('Login Apple belum tersedia untuk akun demo ini.')}><Icon name="apple" size={14}/> Apple</button>
          </div>
          {message && <p className="factory-login-message" role="status">{message}</p>}
          <p className="factory-login-register">Belum punya akun? <button type="button" onClick={() => onNavigate('/register/factory')}>Daftar</button></p>
        </div>

        <aside className="factory-login-side">
          <div className="factory-login-side-copy">
            <span className="factory-login-badge"><Icon name="spark" size={12}/> Sapaan Kembali</span>
            <h2>Senang melihat Anda kembali.</h2>
            <p>Stok gudang, kode QR batch, dan jadwal pengiriman sudah siap untuk dilanjutkan hari ini.</p>
          </div>
          <div className="factory-login-illustration"><WarehouseIllustration/></div>
        </aside>
      </section>
    </div>
  </main>;
}
