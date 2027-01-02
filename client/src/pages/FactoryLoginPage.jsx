import { useState } from 'react';
import { SignInButton } from '@clerk/clerk-react';
import loginIllustration from '../assets/images/Gemini_Generated_Image_05df5d80595b3f5a.jpeg';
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

export default function FactoryLoginPage({ onNavigate, onLogin }) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [message, setMessage] = useState('');

  async function submit(event) {
    event.preventDefault();
    setMessage('');
    try {
      await onLogin({ email: identifier.trim(), password, role: 'PABRIK', remember_me: remember });
    } catch (error) {
      setMessage(error.message || 'Login gagal. Periksa email dan kata sandi.');
    }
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
            <SignInButton mode="modal" strategy="oauth_google" routing="path" signInUrl="/oauth-callback" redirectUrl="/oauth-callback">
              <button type="button"><span className="google-mark">G</span> Google</button>
            </SignInButton>
            <SignInButton mode="modal" strategy="oauth_apple" routing="path" signInUrl="/oauth-callback" redirectUrl="/oauth-callback">
              <button type="button"><Icon name="apple" size={14}/> Apple</button>
            </SignInButton>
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
          <div className="factory-login-illustration"><img className="factory-warehouse-art" src={loginIllustration} alt="Ilustrasi pekerja memeriksa stok di gudang"/></div>
        </aside>
      </section>
    </div>
  </main>;
}
