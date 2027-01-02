import { useState } from 'react';
import { useAuth, SignInButton, SignUpButton } from '@clerk/clerk-react';
import SellerAuthIllustration from './SellerAuthIllustration.jsx';
import grosirLogin from '../../assets/images/Grosir-Login.jpeg';
import grosirDaftar from '../../assets/images/Grosir-Daftar-Akun.jpeg';
import grosirLupa from '../../assets/images/Grosir-Lupa-Sandi.jpeg';
import '../../assets/css/SellerAuth.css';

const config = {
  login: {
    title: 'Login',
    description: 'Halo! Masuk untuk kelola stok & penjualan warung',
    back: false,
  },
  register: {
    title: 'Daftar Akun',
    description: 'Buat akun warung untuk mulai catat stok dan penjualan',
    back: true,
  },
  forgot: {
    title: 'Lupa Kata Sandi',
    description: 'Masukkan nomor WhatsApp atau email terdaftar untuk menerima kode verifikasi.',
    back: true,
  },
};

function FieldIcon({ name }) {
  const paths = {
    person: <><circle cx="12" cy="8" r="3"/><path d="M5 20a7 7 0 0 1 14 0"/></>,
    store: <><path d="M4 10h16l-1.5-6h-13zM5 10v10h14V10M9 20v-6h6v6"/><path d="M4 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/></>,
    phone: <><rect x="6" y="3" width="12" height="18" rx="2"/><path d="M10 17h4"/></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></>,
    eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></>,
    eyeOff: <><path d="m4 4 16 16"/><path d="M10.6 5.2A10.7 10.7 0 0 1 12 5c6.5 0 10 7 10 7a18 18 0 0 1-3.1 4.1M6.2 6.5C3.5 8.3 2 12 2 12s3.5 7 10 7c1.7 0 3.2-.5 4.6-1.2"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></>,
    clock: <><circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2"/></>,
    qr: <><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2v2h-2zm4 0h2v2h-2zm-4 4h2v2h-2zm4 0h2v2h-2z"/></>,
    bolt: <path d="m13 2-8 12h6l-1 8 8-12h-6z"/>,
    checkCircle: <><circle cx="12" cy="12" r="8"/><path d="m8.5 12 2.5 2.5 4.5-5"/></>,
    sync: <><path d="M20 11a8 8 0 0 0-14.3-4.3L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.3 4.3L20 16"/><path d="M20 20v-4h-4"/></>,
    chat: <><path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H8l-4 3v-5.2A7.5 7.5 0 0 1 5.5 4h7A7.5 7.5 0 0 1 20 11.5Z"/><path d="M8.5 9.5h7m-7 3.5h4.5"/></>,
    shield: <><path d="M12 3 5 6v5c0 4.5 2.8 7.8 7 10 4.2-2.2 7-5.5 7-10V6z"/><path d="m9 12 2 2 4-4"/></>,
    clipboard: <><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6m-6 4h4"/></>,
    back: <><path d="M19 12H5m7 7-7-7 7-7"/></>,
  };
  return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function GoogleMark() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.5a4.7 4.7 0 0 1-2 3.1v2.6h3.3c1.9-1.8 3-4.4 3-7.6Z"/><path fill="#34A853" d="M12 22c2.7 0 5-.9 6.8-2.4l-3.3-2.6c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.8v2.7A10 10 0 0 0 12 22Z"/><path fill="#FBBC05" d="M6.2 13.7a6 6 0 0 1 0-3.4V7.6H2.8a10 10 0 0 0 0 8.8z"/><path fill="#EA4335" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 2.8 7.6l3.4 2.7C7 7.8 9.3 6 12 6Z"/></svg>;
}

function WhatsAppMark() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="#25d366"/><path fill="#fff" d="M12 6.5a5.5 5.5 0 0 0-4.7 8.3L6.5 17.5l2.8-.8A5.5 5.5 0 1 0 12 6.5Zm0 9.8a4.3 4.3 0 0 1-2.3-.7l-.2-.1-1.4.4.4-1.3-.1-.2a4.3 4.3 0 1 1 3.6 1.9Zm2.4-2.9c-.1-.1-.8-.4-1-.4s-.3-.1-.4.1l-.5.7c-.1.1-.2.2-.4.1a4 4 0 0 1-1.2-.7 4.5 4.5 0 0 1-.8-1.1c-.1-.2 0-.3.1-.4l.3-.4v-.3l-.4-1c-.1-.3-.2-.3-.4-.3h-.4c-.1 0-.3.1-.4.2-.2.2-.6.6-.6 1.4 0 .8.6 1.6.7 1.7.1.2 1.1 1.7 2.7 2.4 1.5.6 1.7.5 2 .5.3 0 1-.4 1.1-.8.1-.4.1-.7.1-.8z"/></svg>;
}

export default function SellerAuthPage({ mode = 'login', onNavigate, onLogin, onRegister, loginPath = '/login/seller' }) {
  const [ownerName, setOwnerName] = useState('');
  const [shopName, setShopName] = useState('');
  const [contact, setContact] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otpLogin, setOtpLogin] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const { isSignedIn } = useAuth();
  const current = config[mode] || config.login;

  async function submit(event) {
    event.preventDefault();
    setMessage('');
    if (mode === 'login') {
      if (otpLogin) {
        setMessage('Kode OTP WhatsApp sudah dikirim ke ' + contact + '.');
        return;
      }
      setLoading(true);
      try {
        await onLogin?.({ email: contact.trim(), password, role: 'TOKO' });
      } catch (err) {
        setMessage(err.message || 'Login gagal. Periksa email dan kata sandi.');
      } finally {
        setLoading(false);
      }
      return;
    }
    if (mode === 'register') {
      // Validasi client-side
      if (!ownerName.trim() || !shopName.trim() || !contact.trim() || !password) {
        setMessage('Semua field wajib diisi');
        return;
      }
      if (password.length < 6) {
        setMessage('Kata sandi minimal 6 karakter');
        return;
      }
      // Validasi format email/phone sederhana
      const isEmail = contact.includes('@');
      const isPhone = /^[\d\s+\-()]{10,}$/.test(contact);
      if (!isEmail && !isPhone) {
        setMessage('Masukkan email atau nomor WhatsApp yang valid');
        return;
      }

      setLoading(true);
      setMessage('');
      try {
        const payload = {
          email: contact.trim().toLowerCase(),
          password,
          name: ownerName.trim(),
          shopName: shopName.trim(),
        };
        if (onRegister) {
          await onRegister(payload);
        } else {
          const res = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...payload, role: 'TOKO' }),
            credentials: 'include',
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error?.message || 'Registrasi gagal');
          await onLogin?.({ email: payload.email, password, role: 'TOKO' });
        }
      } catch (err) {
        setMessage(err.message || 'Registrasi gagal');
      } finally {
        setLoading(false);
      }
      return;
    }
    setMessage('Kode OTP sudah dikirim ke ' + contact + '.');
  }

  function field({ label, placeholder, value, onChange, icon, type = 'text', autoComplete, passwordField = false }) {
    return <label className='seller-auth-field'>
      <span className='seller-auth-field-icon'><FieldIcon name={icon}/></span>
      <span className='seller-auth-sr-only'>{label}</span>
      <input type={passwordField && showPassword ? 'text' : type} placeholder={placeholder} value={value} onChange={event => onChange(event.target.value)} autoComplete={autoComplete} required minLength={passwordField ? 6 : undefined}/>
      {passwordField && <button type='button' className='seller-auth-eye' aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}><FieldIcon name='eye'/></button>}
    </label>;
  }

  if (mode === 'login') {
    return <main className="seller-login-page">
      <section className="seller-login-left">
        <header className="seller-login-brand">
          <span className="seller-login-logo"><FieldIcon name="store"/></span>
          <div><b>Warung Segar</b><small>Kasir &amp; Stok FEFO</small></div>
        </header>

        <div className="seller-login-hero">
          <img className="seller-login-illustration" src={grosirLogin} alt="Pemilik warung melambai di balik meja" draggable="false"/>
          <h1>Stok warung selalu segar,<br/>jualan makin tenang.</h1>
          <p>Catat penjualan harian, pantau urutan kedaluwarsa FEFO, dan terima barang lewat QR dalam satu layar.</p>
        </div>

        <div className="seller-login-features">
          <div className="seller-login-feature">
            <span className="seller-login-feature-icon"><FieldIcon name="clock"/></span>
            <b>Urutan FEFO</b>
            <p>Stok terdekat dijual duluan</p>
          </div>
          <div className="seller-login-feature">
            <span className="seller-login-feature-icon"><FieldIcon name="qr"/></span>
            <b>Scan QR Krat</b>
            <p>Atau unggah dari galeri</p>
          </div>
          <div className="seller-login-feature">
            <span className="seller-login-feature-icon"><FieldIcon name="bolt"/></span>
            <b>Kasir 1 Klik</b>
            <p>Cepat di HP maupun web</p>
          </div>
        </div>
      </section>

      <section className="seller-login-right">
        <div className="seller-login-brand seller-login-mobile-head">
          <span className="seller-login-logo"><FieldIcon name="store"/></span>
          <div><b>Warung Segar</b><small>Kasir &amp; Stok FEFO</small></div>
        </div>
        <span className="seller-login-topnote">Versi Web · Warung Bu Sari</span>

        <div className="seller-login-panel">
          <div className="seller-login-main">
            <div className="seller-login-heading">
              <h1>Login</h1>
              <p>Halo! Masuk untuk mulai mengelola kasir &amp; stok warung.</p>
            </div>

            <form className="seller-login-form" onSubmit={submit}>
              <label className="seller-login-field">
                <span className="seller-login-field-icon"><FieldIcon name={otpLogin ? 'phone' : 'mail'}/></span>
                <span className="seller-auth-sr-only">{otpLogin ? 'Nomor WhatsApp' : 'Email atau Nomor HP'}</span>
                <input type={otpLogin ? 'tel' : 'text'} placeholder={otpLogin ? 'Nomor WhatsApp' : 'Email atau Nomor HP'} value={contact} onChange={event => setContact(event.target.value)} autoComplete={otpLogin ? 'tel' : 'username'} required/>
              </label>
              {!otpLogin && <label className="seller-login-field">
                <span className="seller-login-field-icon"><FieldIcon name="lock"/></span>
                <span className="seller-auth-sr-only">Kata sandi</span>
                <input type={showPassword ? 'text' : 'password'} placeholder="Kata sandi" value={password} onChange={event => setPassword(event.target.value)} autoComplete="current-password" required minLength={6}/>
                <button type="button" className="seller-login-eye" aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}><FieldIcon name={showPassword ? 'eye' : 'eyeOff'}/></button>
              </label>}
              <div className="seller-login-options">
                {otpLogin ? <button type="button" className="seller-login-link" onClick={() => setOtpLogin(false)}>Masuk dengan kata sandi</button> : <span/>}
                <button type="button" className="seller-login-link seller-login-forgot" onClick={() => onNavigate('/seller/forgot-password')}>Lupa kata sandi?</button>
              </div>
              <button type="submit" className="seller-login-submit">{otpLogin ? 'Kirim Kode OTP' : 'Masuk'}</button>
            </form>

            {message && <p className="seller-login-message" role="status">{message}</p>}

            <div className="seller-login-divider"><span>atau</span></div>
            <div className="seller-login-social">
              <SignInButton mode="modal" strategy="oauth_google" routing="path" signInUrl="/oauth-callback" redirectUrl="/oauth-callback">
                <button type="button" className="seller-login-google"><GoogleMark/> Google</button>
              </SignInButton>
              <button type="button" className="seller-login-whatsapp" onClick={() => { setOtpLogin(true); setMessage('Masukkan nomor WhatsApp untuk menerima kode masuk.'); }}><WhatsAppMark/> WhatsApp OTP</button>
            </div>
          </div>

          <footer className="seller-login-footer">
            Belum punya akun? <button type="button" onClick={() => onNavigate('/seller/register')}>Daftar sekarang</button>
          </footer>
        </div>
      </section>
    </main>;
  }

  if (mode === 'register') {
    return <main className="seller-login-page seller-register-page">
      <section className="seller-login-left">
        <header className="seller-login-brand">
          <span className="seller-login-logo"><FieldIcon name="store"/></span>
          <div><b>Warung Segar</b><small>Kasir &amp; Stok FEFO</small></div>
        </header>

        <div className="seller-login-hero seller-register-hero">
          <img className="seller-login-illustration seller-register-illustration" src={grosirDaftar} alt="Pemilik warung mendaftarkan akun warung" draggable="false"/>
          <h1>Mulai kelola warung lebih<br/>teratur dalam 2 menit.</h1>
          <p>Daftarkan warung Anda sekali, lalu pantau stok masuk, tanggal kedaluwarsa, dan penjualan harian dari HP maupun web.</p>
        </div>

        <div className="seller-login-features">
          <div className="seller-login-feature">
            <span className="seller-login-feature-icon"><FieldIcon name="checkCircle"/></span>
            <b>Gratis Mulai</b>
            <p>Tanpa biaya awal</p>
          </div>
          <div className="seller-login-feature">
            <span className="seller-login-feature-icon"><FieldIcon name="sync"/></span>
            <b>Sinkron HP &amp; Web</b>
            <p>Data stok selalu sama</p>
          </div>
          <div className="seller-login-feature">
            <span className="seller-login-feature-icon"><FieldIcon name="chat"/></span>
            <b>Bantuan Cepat</b>
            <p>Lewat WhatsApp resmi</p>
          </div>
        </div>
      </section>

      <section className="seller-login-right">
        <div className="seller-login-brand seller-login-mobile-head">
          <span className="seller-login-logo"><FieldIcon name="store"/></span>
          <div><b>Warung Segar</b><small>Kasir &amp; Stok FEFO</small></div>
        </div>
        <div className="seller-register-topbar">
          <button type="button" className="seller-register-back" onClick={() => onNavigate(loginPath)}><FieldIcon name="back"/> Kembali</button>
          <span className="seller-login-topnote">Versi Web · Pendaftaran</span>
        </div>

        <div className="seller-login-panel">
          <div className="seller-login-main seller-register-main">
            <div className="seller-login-heading">
              <h1>Daftar Akun</h1>
              <p>Buat akun warung untuk mulai catat stok dan penjualan.</p>
            </div>

            <form className="seller-login-form seller-register-form" onSubmit={submit}>
              <label className="seller-login-field">
                <span className="seller-login-field-icon"><FieldIcon name="person"/></span>
                <span className="seller-auth-sr-only">Nama pemilik</span>
                <input type="text" placeholder="Nama pemilik (cth: Bu Sari)" value={ownerName} onChange={event => setOwnerName(event.target.value)} autoComplete="name" required/>
              </label>
              <label className="seller-login-field">
                <span className="seller-login-field-icon"><FieldIcon name="store"/></span>
                <span className="seller-auth-sr-only">Nama warung</span>
                <input type="text" placeholder="Nama warung (cth: Warung Bu Sari)" value={shopName} onChange={event => setShopName(event.target.value)} autoComplete="organization" required/>
              </label>
              <label className="seller-login-field">
                <span className="seller-login-field-icon"><FieldIcon name="phone"/></span>
                <span className="seller-auth-sr-only">Nomor WhatsApp</span>
                <input type="tel" placeholder="Nomor WhatsApp" value={contact} onChange={event => setContact(event.target.value)} autoComplete="tel" required/>
              </label>
              <label className="seller-login-field">
                <span className="seller-login-field-icon"><FieldIcon name="lock"/></span>
                <span className="seller-auth-sr-only">Buat kata sandi</span>
                <input type={showPassword ? 'text' : 'password'} placeholder="Buat kata sandi (min. 6 karakter)" value={password} onChange={event => setPassword(event.target.value)} autoComplete="new-password" required minLength={6}/>
                <button type="button" className="seller-login-eye" aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}><FieldIcon name={showPassword ? 'eye' : 'eyeOff'}/></button>
              </label>
              <button type="submit" className="seller-login-submit seller-register-submit" disabled={loading}>
                {loading ? 'Memproses...' : 'Daftar Sekarang'}
              </button>
            </form>

            {message && <p className="seller-login-message" role="status">{message}</p>}

            <div className="seller-login-divider"><span>atau</span></div>
            <SignUpButton mode="modal" strategy="oauth_google" routing="path" signUpUrl="/oauth-callback" redirectUrl="/oauth-callback">
              <button type="button" className="seller-login-google seller-register-google"><GoogleMark/> Daftar dengan Google</button>
            </SignUpButton>
          </div>

          <footer className="seller-login-footer">
            Sudah punya akun? <button type="button" onClick={() => onNavigate(loginPath)}>Masuk di sini</button>
          </footer>
        </div>
      </section>
    </main>;
  }

  if (mode === 'forgot') {
    return <main className="seller-login-page seller-forgot-page">
      <section className="seller-login-left">
        <header className="seller-login-brand">
          <span className="seller-login-logo"><FieldIcon name="store"/></span>
          <div><b>Warung Segar</b><small>Kasir &amp; Stok FEFO</small></div>
        </header>

        <div className="seller-login-hero seller-forgot-hero">
          <img className="seller-login-illustration seller-register-illustration" src={grosirLupa} alt="Pemilik warung sedang mengingat kata sandi" draggable="false"/>
          <h1>Lupa kata sandi? Tenang,<br/>pulihkan dalam hitungan detik.</h1>
          <p>Kami kirimkan kode verifikasi 6 digit langsung ke WhatsApp atau email terdaftar tanpa mengubah data stok Anda.</p>
        </div>

        <div className="seller-login-features">
          <div className="seller-login-feature">
            <span className="seller-login-feature-icon"><FieldIcon name="chat"/></span>
            <b>OTP WhatsApp</b>
            <p>Masuk instan 6 digit</p>
          </div>
          <div className="seller-login-feature">
            <span className="seller-login-feature-icon"><FieldIcon name="shield"/></span>
            <b>Akun Aman</b>
            <p>Verifikasi dua langkah</p>
          </div>
          <div className="seller-login-feature">
            <span className="seller-login-feature-icon"><FieldIcon name="clipboard"/></span>
            <b>Stok Tetap Utuh</b>
            <p>Catatan jualan terjaga</p>
          </div>
        </div>
      </section>

      <section className="seller-login-right">
        <div className="seller-login-brand seller-login-mobile-head">
          <span className="seller-login-logo"><FieldIcon name="store"/></span>
          <div><b>Warung Segar</b><small>Kasir &amp; Stok FEFO</small></div>
        </div>
        <div className="seller-register-topbar">
          <button type="button" className="seller-register-back" onClick={() => onNavigate(loginPath)}><FieldIcon name="back"/> Kembali</button>
          <span className="seller-login-topnote">Versi Web · Pemulihan</span>
        </div>

        <div className="seller-login-panel">
          <div className="seller-login-main seller-forgot-main">
            <div className="seller-login-heading">
              <h1>Lupa Kata Sandi</h1>
              <p>Masukkan nomor WhatsApp atau email terdaftar untuk menerima kode verifikasi.</p>
            </div>

            <form className="seller-login-form seller-forgot-form" onSubmit={submit}>
              <label className="seller-login-field">
                <span className="seller-login-field-icon"><FieldIcon name="chat"/></span>
                <span className="seller-auth-sr-only">Nomor WhatsApp atau Email</span>
                <input type="text" placeholder="Nomor WhatsApp atau Email" value={contact} onChange={event => setContact(event.target.value)} autoComplete="username" required/>
              </label>
              <button type="submit" className="seller-login-submit seller-forgot-submit">Kirim Kode OTP</button>
            </form>

            {message && <p className="seller-login-message" role="status">{message}</p>}

            <div className="seller-forgot-steps">
              <div className="seller-forgot-steps-title">Alur pemulihan akun</div>
              <div className="seller-forgot-step-grid">
                <div className="seller-forgot-step"><small>01</small><b>Isi Kontak</b></div>
                <div className="seller-forgot-step"><small>02</small><b>Cek OTP</b></div>
                <div className="seller-forgot-step"><small>03</small><b>Sandi Baru</b></div>
              </div>
              <div className="seller-forgot-help">
                <span><FieldIcon name="chat"/></span>
                <p>Nomor sudah tidak aktif? Hubungi CS Warung Segar di <b>0811-2200-3844</b>.</p>
              </div>
            </div>
          </div>

          <footer className="seller-login-footer">
            Ingat kata sandi Anda? <button type="button" onClick={() => onNavigate(loginPath)}>Kembali ke Login</button>
          </footer>
        </div>
      </section>
    </main>;
  }

  return <main className="seller-auth-page">
    <section className={`seller-auth-screen seller-auth-screen-${mode}`}>
      <header className="seller-auth-header">
        {mode === 'login' ? <button type="button" className="seller-auth-back" onClick={() => onNavigate('/login')}><FieldIcon name="back"/> Pilih peran</button> : current.back ? <button type="button" className="seller-auth-back" onClick={() => onNavigate('/login/seller')}><FieldIcon name="back"/> Kembali</button> : <span/>}
        <span className="seller-auth-shop-label">Warung Segar</span>
      </header>
      <SellerAuthIllustration mode={mode}/>
      <div className="seller-auth-heading"><h1>{current.title}</h1><p>{current.description}</p></div>
      <form className="seller-auth-form" onSubmit={submit}>
        {mode === 'register' && <>
          {field({ label: 'Nama pemilik', placeholder: 'Nama pemilik (cth: Bu Sari)', value: ownerName, onChange: setOwnerName, icon: 'person', autoComplete: 'name' })}
          {field({ label: 'Nama warung', placeholder: 'Nama warung (cth: Warung Bu Sari)', value: shopName, onChange: setShopName, icon: 'store', autoComplete: 'organization' })}
        </>}
        {mode === 'login' && field({ label: otpLogin ? 'Nomor WhatsApp' : 'Nomor WhatsApp atau email', placeholder: otpLogin ? 'Nomor WhatsApp' : 'Email atau Nomor HP', value: contact, onChange: setContact, icon: otpLogin ? 'phone' : 'mail', type: otpLogin ? 'tel' : 'text', autoComplete: otpLogin ? 'tel' : 'username' })}
        {mode === 'register' && field({ label: 'Nomor WhatsApp', placeholder: 'Nomor WhatsApp', value: contact, onChange: setContact, icon: 'phone', type: 'tel', autoComplete: 'tel' })}
        {mode === 'forgot' && field({ label: 'Nomor WhatsApp atau email', placeholder: 'Nomor WhatsApp atau Email', value: contact, onChange: setContact, icon: 'mail', autoComplete: 'username' })}
        {mode === 'login' && !otpLogin && field({ label: 'Kata sandi', placeholder: 'Kata sandi', value: password, onChange: setPassword, icon: 'lock', type: 'password', autoComplete: 'current-password', passwordField: true })}
        {mode === 'register' && field({ label: 'Buat kata sandi', placeholder: 'Buat kata sandi (min. 6 karakter)', value: password, onChange: setPassword, icon: 'lock', type: 'password', autoComplete: 'new-password', passwordField: true })}
        {mode === 'login' && <div className='seller-auth-options'>{otpLogin ? <button type='button' className='seller-auth-text-button' onClick={() => setOtpLogin(false)}>Masuk dengan kata sandi</button> : <span/>}<button type='button' className='seller-auth-text-button' onClick={() => onNavigate('/seller/forgot-password')}>Lupa kata sandi?</button></div>}
        <button type='submit' className='seller-auth-submit' disabled={loading}>{mode === 'login' ? otpLogin ? 'Kirim Kode OTP' : loading ? 'Memproses...' : 'Masuk' : mode === 'register' ? 'Daftar Sekarang' : 'Kirim Kode OTP'}</button>
      </form>
      {message && <p className='seller-auth-message' role='status'>{message}</p>}
      {mode !== 'forgot' && <>
        <div className='seller-auth-divider'><span>atau</span></div>
        {mode === 'register' ? (
          <SignUpButton mode="modal" strategy="oauth_google" routing="path" signUpUrl="/oauth-callback" redirectUrl="/oauth-callback">
            <button type="button" className="seller-auth-google"><GoogleMark/> Daftar dengan Google</button>
          </SignUpButton>
        ) : (
          <SignInButton mode="modal" strategy="oauth_google" routing="path" signInUrl="/oauth-callback" redirectUrl="/oauth-callback">
            <button type="button" className="seller-auth-google"><GoogleMark/> Masuk dengan Google</button>
          </SignInButton>
        )}
        {mode === 'login' && <button type='button' className='seller-auth-whatsapp' onClick={() => { setOtpLogin(true); setMessage('Masukkan nomor WhatsApp untuk menerima kode masuk.'); }}><span>▣</span> Masuk dengan OTP WhatsApp</button>}
      </>}
      <footer className='seller-auth-footer'>
        {mode === 'login' && <>Belum punya akun? <button type='button' onClick={() => onNavigate('/seller/register')}>Daftar sekarang</button></>}
        {mode === 'register' && <>Sudah punya akun? <button type='button' onClick={() => onNavigate('/login/seller')}>Masuk di sini</button></>}
        {mode === 'forgot' && <>Ingat kata sandi Anda? <button type='button' onClick={() => onNavigate('/login/seller')}>Kembali ke Login</button></>}
      </footer>
    </section>
  </main>;
}