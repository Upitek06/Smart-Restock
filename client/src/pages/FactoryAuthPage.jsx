import { useState } from 'react';
import { SignInButton, SignUpButton } from '@clerk/clerk-react';
import registerIllustration from '../assets/images/Daftar-Akun-Baru.jpeg';
import forgotIllustration from '../assets/images/Lupa-Password2.jpeg';
import resetIllustration from '../assets/images/Ganti-Sandi-Baru.jpeg';
import '../assets/css/FactoryAuthPage.css';

function AuthIcon({ name, size = 16 }) {
  const shapes = {
    brand: <><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M8 8h8v8H8zM8 12h8M12 8v8"/></>,
    back: <><path d="M19 12H5m7 7-7-7 7-7"/></>,
    next: <><path d="M5 12h14m-7-7 7 7-7 7"/></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></>,
    user: <><circle cx="12" cy="8" r="3"/><path d="M5 20a7 7 0 0 1 14 0"/></>,
    store: <><path d="M4 10h16v10H4zM3 10l2-6h14l2 6M8 20v-6h8v6"/><path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/></>,
    eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    sprout: <><path d="M12 21v-8"/><path d="M12 13c0-4.4 3.1-7.5 7.5-7.5 0 4.4-3.1 7.5-7.5 7.5Z"/><path d="M12 16c0-3.5-2.5-6-6-6 0 3.5 2.5 6 6 6Z"/></>,
    clock: <><circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2"/></>,
    send: <><path d="M21 3 14 21l-3.5-7.5L3 10z"/><path d="M21 3 10.5 13.5"/></>,
    shield: <><path d="M12 3 5 6v5c0 4.5 2.8 7.8 7 10 4.2-2.2 7-5.5 7-10V6z"/><path d="m9 12 2 2 4-4"/></>,
    apple: <path fill="currentColor" stroke="none" d="M16.7 12.8c0-2.1 1.7-3.1 1.8-3.2-1-1.5-2.6-1.7-3.2-1.7-1.4-.1-2.7.8-3.4.8-.7 0-1.8-.8-3-.8-1.5 0-2.9.9-3.7 2.2-1.6 2.7-.4 6.7 1.1 8.9.7 1.1 1.5 2.2 2.6 2.1 1-.1 1.4-.7 2.7-.7s1.7.7 2.8.7c1.2 0 1.9-1 2.5-2.1.8-1.2 1.1-2.4 1.1-2.5 0 0-2.3-.9-2.3-3.7ZM14.5 6.5c.6-.7 1-1.6.9-2.5-.8 0-1.8.5-2.4 1.2-.5.6-1 1.5-.9 2.4.9.1 1.8-.4 2.4-1.1Z"/>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{shapes[name]}</svg>;
}

function AuthArtwork({ mode }) {
  return <svg className="factory-auth-art" viewBox="0 0 420 250" role="img" aria-label={mode === 'register' ? 'Ilustrasi jaringan distribusi pabrik' : mode === 'forgot' ? 'Ilustrasi pemulihan akses akun' : 'Ilustrasi keamanan kata sandi'}>
    <defs><linearGradient id="factoryAuthBg" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#33465a"/><stop offset="1" stopColor="#1b273c"/></linearGradient><linearGradient id="factoryAuthAccent" x1="0" y1="0" x2="1" y2="1"><stop stopColor="#6ae0bf"/><stop offset="1" stopColor="#2eaa98"/></linearGradient></defs>
    <rect width="420" height="250" rx="22" fill="url(#factoryAuthBg)"/>
    <circle cx="333" cy="47" r="35" fill="#85dfca" opacity=".12"/><circle cx="83" cy="200" r="42" fill="#778ae0" opacity=".1"/>
    {mode === 'register' ? <>
      <path d="M50 186 205 85l165 101" fill="none" stroke="#7288a0" strokeWidth="2" strokeDasharray="5 6"/>
      <rect x="39" y="118" width="93" height="68" rx="10" fill="#43566d" stroke="#9ab0bb" strokeWidth="2"/><path d="M52 118V98h68v20" fill="none" stroke="#a7bbc3" strokeWidth="5"/><rect x="54" y="137" width="25" height="32" rx="3" fill="#d7a274"/><rect x="88" y="135" width="27" height="34" rx="3" fill="#efc394"/>
      <rect x="165" y="56" width="91" height="76" rx="12" fill="#34465c" stroke="#9aafbe" strokeWidth="2"/><path d="M179 79h63M179 91h44M179 106h52" stroke="#74d6bd" strokeWidth="4" strokeLinecap="round"/><circle cx="216" cy="155" r="20" fill="url(#factoryAuthAccent)"/><path d="m207 155 6 6 12-14" fill="none" stroke="#14384a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      <rect x="292" y="117" width="89" height="69" rx="10" fill="#43566d" stroke="#9ab0bb" strokeWidth="2"/><path d="M305 117V98h63v19" fill="none" stroke="#a7bbc3" strokeWidth="5"/><rect x="308" y="135" width="25" height="34" rx="3" fill="#e5b07b"/><rect x="341" y="137" width="25" height="32" rx="3" fill="#d19266"/>
      <circle cx="205" cy="85" r="8" fill="#f2cc82"/><circle cx="50" cy="186" r="8" fill="#f2cc82"/><circle cx="370" cy="186" r="8" fill="#f2cc82"/>
    </> : <>
      <path d="M210 42 301 78v62c0 43-39 74-91 91-52-17-91-48-91-91V78z" fill="#30435a" stroke="#8498aa" strokeWidth="3"/>
      <path d="M210 58 286 88v52c0 34-31 59-76 76-45-17-76-42-76-76V88z" fill="#26364b"/>
      {mode === 'forgot' ? <>
        <rect x="160" y="107" width="100" height="70" rx="10" fill="#dce8e9"/><path d="m162 112 48 39 48-39" fill="none" stroke="#6a8793" strokeWidth="5" strokeLinejoin="round"/><rect x="245" y="72" width="53" height="45" rx="12" fill="url(#factoryAuthAccent)"/><path d="M257 72V61a14 14 0 0 1 28 0v11" fill="none" stroke="#d5f4e8" strokeWidth="6"/><circle cx="271" cy="94" r="4" fill="#24405a"/>
      </> : <>
        <rect x="164" y="109" width="92" height="70" rx="12" fill="url(#factoryAuthAccent)"/><path d="M183 109V91a27 27 0 0 1 54 0v18" fill="none" stroke="#b7eadf" strokeWidth="9"/><circle cx="210" cy="139" r="7" fill="#24405a"/><path d="M210 146v13" stroke="#24405a" strokeWidth="5" strokeLinecap="round"/><path d="m180 188 19 17 43-43" fill="none" stroke="#f2cc82" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/>
      </>}
      <circle cx="115" cy="95" r="5" fill="#f2cc82"/><circle cx="315" cy="171" r="7" fill="#78d8bc"/><path d="M91 122h34m-17-17v34M307 77h30m-15-15v30" stroke="#8096a9" strokeWidth="2" strokeLinecap="round"/>
    </>}
  </svg>;
}

const copy = {
  register: { title: 'Buat Akun Pabrik Baru', description: 'Lengkapi data usaha untuk mulai mengelola distribusi.' },
  forgot: { title: 'Lupa Kata Sandi?', description: 'Masukkan email atau nomor HP terdaftar untuk menerima kode verifikasi.' },
  reset: { title: 'Kata Sandi Baru', description: 'Masukkan kode verifikasi dan buat kata sandi baru.' },
};

export default function FactoryAuthPage({ mode, onNavigate, onRegister }) {
  const [name, setName] = useState('');
  const [business, setBusiness] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const config = copy[mode];

  async function submit(event) {
    event.preventDefault();
    if (mode === 'register') {
      if (!name.trim() || !business.trim() || !identifier.trim() || !password) {
        setMessage('Semua field wajib diisi');
        return;
      }
      if (password.length < 8) {
        setMessage('Kata sandi minimal 8 karakter');
        return;
      }
      if (!identifier.includes('@')) {
        setMessage('Masukkan email yang valid');
        return;
      }
      if (!agreed) {
        setMessage('Harus menyetujui syarat & ketentuan');
        return;
      }

      setLoading(true);
      setMessage('');
      try {
        const payload = {
          email: identifier.trim().toLowerCase(),
          password,
          name: name.trim(),
          business: business.trim(),
        };
        if (onRegister) {
          await onRegister(payload);
        } else {
          const res = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...payload, shopName: business.trim(), role: 'PABRIK' }),
            credentials: 'include',
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error?.message || 'Registrasi gagal');
          onNavigate('/factory');
        }
      } catch (err) {
        setMessage(err.message || 'Registrasi gagal');
      } finally {
        setLoading(false);
      }
      return;
    }
    if (mode === 'forgot') {
      setMessage('Kode verifikasi sudah dikirim. Periksa email atau WhatsApp Anda.');
      return;
    }
    if (password !== confirm) {
      setMessage('Konfirmasi kata sandi belum sama.');
      return;
    }
    setMessage('Kata sandi berhasil diperbarui. Silakan masuk kembali.');
  }

  if (mode === 'register') {
    return <main className="factory-login-page factory-auth-page factory-register-page">
      <div className="factory-login-shell">
        <header className="factory-login-brandbar">
          <div className="factory-login-brand"><span><AuthIcon name="brand" size={15}/></span><b>JalurStok</b></div>
        </header>

        <section className="factory-login-card factory-login-split factory-register-split" aria-labelledby="factory-auth-title">
          <div className="factory-login-main">
            <div className="factory-login-main-top">
              <button type="button" className="factory-role-back" onClick={() => onNavigate('/login')}><AuthIcon name="back" size={12}/> Peran</button>
            </div>

            <div className="factory-login-intro">
              <h1 id="factory-auth-title">Buat Akun Baru</h1>
              <p>Lengkapi data singkat di bawah ini untuk mulai.</p>
            </div>

            <form className="factory-login-form factory-auth-form factory-register-form" onSubmit={submit}>
              <div className="factory-register-row">
                <div className="factory-input-wrap"><input aria-label="Nama Lengkap" value={name} onChange={event => setName(event.target.value)} placeholder="Nama Lengkap" autoComplete="name" required/></div>
                <div className="factory-input-wrap"><input aria-label="Nama Usaha" value={business} onChange={event => setBusiness(event.target.value)} placeholder="Nama Usaha" autoComplete="organization" required/></div>
              </div>
              <div className="factory-input-wrap factory-register-gap"><input aria-label="Email atau Nomor HP" type="text" value={identifier} onChange={event => setIdentifier(event.target.value)} placeholder="Email atau Nomor HP" autoComplete="email" required/></div>
              <div className="factory-input-wrap factory-register-gap">
                <input aria-label="Kata Sandi" type={showPassword ? 'text' : 'password'} value={password} onChange={event => setPassword(event.target.value)} placeholder="Kata Sandi (min. 8 karakter)" autoComplete="new-password" minLength={8} required/>
                <button type="button" className="factory-password-toggle" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}><AuthIcon name="eye" size={15}/></button>
              </div>
              <button className="factory-login-submit factory-auth-submit factory-register-submit" type="submit" disabled={loading}>
                {loading ? 'Memproses...' : 'Buat Akun '}<AuthIcon name="next" size={15}/>
              </button>
            </form>

            <div className="factory-social-options factory-auth-social">
              <SignUpButton mode="modal" strategy="oauth_google" routing="path" signUpUrl="/oauth-callback" redirectUrl="/oauth-callback">
                <button type="button"><span className="google-mark">G</span> Google</button>
              </SignUpButton>
              <SignUpButton mode="modal" strategy="oauth_apple" routing="path" signUpUrl="/oauth-callback" redirectUrl="/oauth-callback">
                <button type="button"><AuthIcon name="apple" size={13}/> Apple</button>
              </SignUpButton>
            </div>
            {message && <p className="factory-login-message" role="status">{message}</p>}
            <p className="factory-auth-footnote mode-register factory-login-register">Sudah punya akun? <button type="button" onClick={() => onNavigate('/login/factory')}>Masuk</button></p>
          </div>

          <aside className="factory-login-side factory-register-side">
            <div className="factory-login-side-copy">
              <span className="factory-login-badge factory-register-badge"><AuthIcon name="sprout" size={12}/> Langkah Pertama</span>
              <h2>Mulai alur kerja yang<br/>lebih terhubung.</h2>
              <p>Siapkan akun dalam satu menit untuk mencatat batch, memantau stok, dan mengatur pengiriman.</p>
            </div>
            <div className="factory-login-illustration"><img className="factory-warehouse-art" src={registerIllustration} alt="Ilustrasi alur distribusi JalurStok"/></div>
          </aside>
        </section>
      </div>
    </main>;
  }

  if (mode === 'forgot') {
    return <main className="factory-login-page factory-auth-page factory-forgot-page">
      <div className="factory-login-shell">
        <header className="factory-login-brandbar">
          <div className="factory-login-brand"><span><AuthIcon name="brand" size={15}/></span><b>JalurStok</b></div>
        </header>

        <section className="factory-login-card factory-login-split factory-forgot-split" aria-labelledby="factory-auth-title">
          <div className="factory-login-main">
            <div className="factory-login-main-top">
              <button type="button" className="factory-role-back" onClick={() => onNavigate('/login/factory')}><AuthIcon name="back" size={12}/> Masuk</button>
            </div>

            <div className="factory-forgot-middle">
              <div className="factory-login-intro">
                <h1 id="factory-auth-title">Lupa Kata Sandi?</h1>
                <p>Masukkan email atau nomor HP terdaftar untuk menerima kode verifikasi.</p>
              </div>

              <form className="factory-login-form factory-auth-form factory-forgot-form" onSubmit={submit}>
                <label className="factory-field-label" htmlFor="factory-auth-identifier-forgot">Email atau Nomor HP</label>
                <div className="factory-input-wrap"><input id="factory-auth-identifier-forgot" type="text" value={identifier} onChange={event => setIdentifier(event.target.value)} placeholder="nama@perusahaan.co.id" autoComplete="username" required/></div>
                <button className="factory-login-submit factory-auth-submit factory-forgot-submit" type="submit">Kirim Kode Verifikasi <AuthIcon name="send" size={15}/></button>
              </form>

              {message && <p className="factory-login-message" role="status">{message}</p>}
            </div>
            <div className="factory-forgot-footer">
              <button type="button" onClick={() => onNavigate('/login/factory')}>Kembali ke Masuk</button>
              <button type="button" onClick={() => onNavigate('/reset-password/factory')}>Sudah punya kode?</button>
            </div>
          </div>

          <aside className="factory-login-side factory-forgot-side">
            <div className="factory-login-side-copy">
              <span className="factory-login-badge factory-forgot-badge"><AuthIcon name="clock" size={12}/> Pemulihan Akun</span>
              <h2>Lupa kata sandi? Tenang saja.</h2>
              <p>Hal seperti ini sering terjadi. Kami kirimkan kode 6 digit agar Anda bisa langsung masuk lagi.</p>
            </div>
            <div className="factory-login-illustration"><img className="factory-warehouse-art" src={forgotIllustration} alt="Ilustrasi pemulihan akun"/></div>
          </aside>
        </section>
      </div>
    </main>;
  }

  if (mode === 'reset') {
    return <main className="factory-login-page factory-auth-page factory-reset-page">
      <div className="factory-login-shell">
        <header className="factory-login-brandbar">
          <div className="factory-login-brand"><span><AuthIcon name="brand" size={15}/></span><b>JalurStok</b></div>
        </header>

        <section className="factory-login-card factory-login-split factory-reset-split" aria-labelledby="factory-auth-title">
          <div className="factory-login-main">
            <div className="factory-login-main-top">
              <button type="button" className="factory-role-back" onClick={() => onNavigate('/login/factory')}><AuthIcon name="back" size={12}/> Masuk</button>
            </div>

            <div className="factory-reset-middle">
              <div className="factory-login-intro">
                <h1 id="factory-auth-title">Kata Sandi Baru</h1>
                <p>Masukkan kode verifikasi 6 digit dan buat kata sandi baru.</p>
              </div>

              <form className="factory-login-form factory-auth-form factory-reset-form" onSubmit={submit}>
                <div className="factory-input-wrap"><input aria-label="Kode Verifikasi" value={code} onChange={event => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="Kode Verifikasi (6 Digit)" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="one-time-code" required/></div>
                <div className="factory-input-wrap">
                  <input aria-label="Kata Sandi Baru" type={showPassword ? 'text' : 'password'} value={password} onChange={event => setPassword(event.target.value)} placeholder="Kata Sandi Baru (min. 8 karakter)" autoComplete="new-password" minLength={8} required/>
                  <button type="button" className="factory-password-toggle" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}><AuthIcon name="eye" size={15}/></button>
                </div>
                <div className="factory-input-wrap">
                  <input aria-label="Konfirmasi Kata Sandi Baru" type={showPassword ? 'text' : 'password'} value={confirm} onChange={event => setConfirm(event.target.value)} placeholder="Konfirmasi Kata Sandi Baru" autoComplete="new-password" minLength={8} required/>
                  <button type="button" className="factory-password-toggle" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}><AuthIcon name="eye" size={15}/></button>
                </div>
                <button className="factory-login-submit factory-auth-submit factory-reset-submit" type="submit">Simpan Kata Sandi Baru <AuthIcon name="check" size={15}/></button>
              </form>

              {message && <p className="factory-login-message" role="status">{message}</p>}
            </div>

            <div className="factory-reset-footer">
              <button type="button" onClick={() => onNavigate('/login/factory')}>Kembali ke Masuk</button>
              <button type="button" onClick={() => onNavigate('/forgot-password/factory')}>Kirim ulang kode</button>
            </div>
          </div>

          <aside className="factory-login-side factory-reset-side">
            <div className="factory-login-side-copy">
              <span className="factory-login-badge factory-reset-badge"><AuthIcon name="shield" size={12}/> Keamanan Baru</span>
              <h2>Kunci baru, akses tetap aman.</h2>
              <p>Buat kombinasi kata sandi baru yang mudah Anda ingat namun tetap kuat menjaga akun Anda.</p>
            </div>
            <div className="factory-login-illustration"><img className="factory-warehouse-art" src={resetIllustration} alt="Ilustrasi keamanan akun"/></div>
          </aside>
        </section>
      </div>
    </main>;
  }

  return <main className="factory-login-page factory-auth-page">
    <section className="factory-login-card factory-auth-card" aria-labelledby="factory-auth-title">
      <header className="factory-login-header">
        <div className="factory-login-brand"><span><AuthIcon name="brand" size={15}/></span><b>JalurStok</b></div>
        <button type="button" className="factory-role-back" onClick={() => onNavigate('/login/factory')}><AuthIcon name="back" size={12}/>{mode === 'register' ? 'Masuk' : 'Kembali'}</button>
      </header>
      <div className="factory-login-illustration factory-auth-illustration"><AuthArtwork mode={mode}/></div>
      <div className="factory-login-intro"><h1 id="factory-auth-title">{config.title}</h1><p>{config.description}</p></div>

      <form className="factory-login-form factory-auth-form" onSubmit={submit}>
        {mode === 'register' && <>
          <label className="factory-field-label" htmlFor="factory-register-name">Nama Lengkap</label>
          <div className="factory-input-wrap"><span><AuthIcon name="user" size={15}/></span><input id="factory-register-name" value={name} onChange={event => setName(event.target.value)} placeholder="Nama lengkap" autoComplete="name" required/></div>
          <label className="factory-field-label factory-auth-field-gap" htmlFor="factory-register-business">Nama Usaha</label>
          <div className="factory-input-wrap"><span><AuthIcon name="store" size={15}/></span><input id="factory-register-business" value={business} onChange={event => setBusiness(event.target.value)} placeholder="Nama pabrik atau perusahaan" autoComplete="organization" required/></div>
        </>}

        {mode !== 'reset' && <>
          <label className={`factory-field-label ${mode === 'register' ? 'factory-auth-field-gap' : ''}`} htmlFor={`factory-auth-identifier-${mode}`}>Email atau Nomor HP</label>
          <div className="factory-input-wrap"><span><AuthIcon name="mail" size={15}/></span><input id={`factory-auth-identifier-${mode}`} type="text" value={identifier} onChange={event => setIdentifier(event.target.value)} placeholder="nama@perusahaan.co.id" autoComplete={mode === 'register' ? 'email' : 'username'} required/></div>
        </>}

        {mode === 'register' && <>
          <label className="factory-field-label factory-auth-field-gap" htmlFor="factory-register-password">Kata Sandi</label>
          <div className="factory-input-wrap"><span><AuthIcon name="lock" size={15}/></span><input id="factory-register-password" type={showPassword ? 'text' : 'password'} value={password} onChange={event => setPassword(event.target.value)} placeholder="Kata sandi (min. 8 karakter)" autoComplete="new-password" minLength={8} required/><button type="button" className="factory-password-toggle" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}><AuthIcon name="eye" size={15}/></button></div>
          <label className="factory-auth-terms"><input type="checkbox" checked={agreed} onChange={event => setAgreed(event.target.checked)} required/> Saya setuju dengan syarat & ketentuan</label>
        </>}

        {mode === 'forgot' && <button className="factory-login-submit factory-auth-submit" type="submit">Kirim Kode Verifikasi <AuthIcon name="next" size={15}/></button>}

        {mode === 'reset' && <>
          <label className="factory-field-label" htmlFor="factory-reset-code">Kode Verifikasi (6 Digit)</label>
          <div className="factory-input-wrap"><span><AuthIcon name="mail" size={15}/></span><input id="factory-reset-code" value={code} onChange={event => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="Kode verifikasi" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} required/></div>
          <label className="factory-field-label factory-auth-field-gap" htmlFor="factory-reset-password">Kata Sandi Baru</label>
          <div className="factory-input-wrap"><span><AuthIcon name="lock" size={15}/></span><input id="factory-reset-password" type={showPassword ? 'text' : 'password'} value={password} onChange={event => setPassword(event.target.value)} placeholder="Kata sandi baru (min. 8 karakter)" autoComplete="new-password" minLength={8} required/><button type="button" className="factory-password-toggle" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}><AuthIcon name="eye" size={15}/></button></div>
          <label className="factory-field-label factory-auth-field-gap" htmlFor="factory-reset-confirm">Konfirmasi Kata Sandi Baru</label>
          <div className="factory-input-wrap"><span><AuthIcon name="lock" size={15}/></span><input id="factory-reset-confirm" type={showPassword ? 'text' : 'password'} value={confirm} onChange={event => setConfirm(event.target.value)} placeholder="Ulangi kata sandi baru" autoComplete="new-password" minLength={8} required/><button type="button" className="factory-password-toggle" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}><AuthIcon name="eye" size={15}/></button></div>
        </>}

        {mode !== 'forgot' && <button className="factory-login-submit factory-auth-submit" type="submit">{mode === 'register' ? 'Buat Akun' : 'Simpan Kata Sandi'} <AuthIcon name="next" size={15}/></button>}
      </form>

      {mode === 'register' && <div className="factory-social-options factory-auth-social">
        <SignUpButton mode="modal" strategy="oauth_google" routing="path" signUpUrl="/oauth-callback" redirectUrl="/oauth-callback">
          <button type="button"><span className="google-mark">G</span> Google</button>
        </SignUpButton>
        <SignUpButton mode="modal" strategy="oauth_apple" routing="path" signUpUrl="/oauth-callback" redirectUrl="/oauth-callback">
          <button type="button"><AuthIcon name="apple" size={13}/> Apple</button>
        </SignUpButton>
      </div>}
      {message && <p className="factory-login-message" role="status">{message}</p>}
      <p className={`factory-auth-footnote mode-${mode}`}>{mode === 'register' ? <>Sudah punya akun? <button type="button" onClick={() => onNavigate('/login/factory')}>Masuk</button></> : mode === 'forgot' ? <><button type="button" onClick={() => onNavigate('/login/factory')}>Kembali ke Masuk</button><button type="button" onClick={() => onNavigate('/reset-password/factory')}>Sudah punya kode?</button></> : <><button type="button" onClick={() => onNavigate('/login/factory')}>Kembali ke Masuk</button><button type="button" onClick={() => onNavigate('/forgot-password/factory')}>Kirim ulang kode</button></>}</p>
    </section>
  </main>;
}
