import { useState } from 'react';
import { post } from '../../api.js';
import SellerAuthIllustration from './SellerAuthIllustration.jsx';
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
    back: <><path d="M19 12H5m7 7-7-7 7-7"/></>,
  };
  return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

export default function SellerAuthPage({ mode = 'login', onNavigate, onLogin, onRegistered }) {
  const [ownerName, setOwnerName] = useState('');
  const [shopName, setShopName] = useState('');
  const [contact, setContact] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [otpLogin, setOtpLogin] = useState(false);
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [storeAddress, setStoreAddress] = useState('');
  const [storeLocation, setStoreLocation] = useState(null);
  const [locationBusy, setLocationBusy] = useState(false);
  const [locationMessage, setLocationMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const current = config[mode] || config.login;

  function captureStoreLocation() {
    if (!navigator.geolocation) {
      setLocationMessage('Browser ini tidak menyediakan lokasi perangkat.');
      return;
    }
    setLocationBusy(true);
    setLocationMessage('Meminta lokasi perangkat…');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setStoreLocation({ lat: coords.latitude, lon: coords.longitude });
        setLocationMessage('Lokasi perangkat siap disimpan untuk peta.');
        setLocationBusy(false);
      },
      (error) => {
        setLocationMessage(error.code === 1 ? 'Izin lokasi ditolak. Pendaftaran tetap bisa dilanjutkan.' : 'Lokasi belum tersedia. Pendaftaran tetap bisa dilanjutkan.');
        setLocationBusy(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }

  async function submit(event) {
    event.preventDefault();
    setMessage('');
    if (mode === 'login') {
      if (otpLogin) {
        setMessage('Login OTP WhatsApp belum dikonfigurasi. Gunakan nomor/email dan kata sandi.');
        return;
      }
      setBusy(true);
      try { await onLogin?.({ email: contact, password }); }
      catch (error) { setMessage(error.message || 'Login gagal.'); }
      finally { setBusy(false); }
      return;
    }
    if (mode === 'register') {
      setBusy(true);
      try {
        const { user } = await post('/auth/register', { role: 'TOKO', full_name: ownerName, store_name: shopName, phone: contact, email, address: storeAddress, password, ...(storeLocation || {}) });
        onRegistered?.(user);
      } catch (error) { setMessage(error.message || 'Pendaftaran gagal.'); }
      finally { setBusy(false); }
      return;
    }
    setMessage('Reset kata sandi lewat OTP belum tersedia. Hubungi pengelola akun.');
  }

  function field({ label, placeholder, value, onChange, icon, type = 'text', autoComplete, passwordField = false }) {
    return <label className="seller-auth-field">
      <span className="seller-auth-field-icon"><FieldIcon name={icon}/></span>
      <span className="seller-auth-sr-only">{label}</span>
      <input type={passwordField && showPassword ? 'text' : type} placeholder={placeholder} value={value} onChange={event => onChange(event.target.value)} autoComplete={autoComplete} required minLength={passwordField ? 8 : undefined}/>
      {passwordField && <button type="button" className="seller-auth-eye" aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}><FieldIcon name="eye"/></button>}
    </label>;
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
        {mode === 'register' && <>
          {field({ label: 'Email', placeholder: 'Email untuk login', value: email, onChange: setEmail, icon: 'mail', type: 'email', autoComplete: 'email' })}
          {field({ label: 'Alamat warung', placeholder: 'Alamat warung', value: storeAddress, onChange: setStoreAddress, icon: 'store', autoComplete: 'street-address' })}
          <div className="seller-auth-location-control"><button type="button" onClick={captureStoreLocation} disabled={locationBusy}>{locationBusy ? 'Mengambil lokasi…' : storeLocation ? 'Perbarui lokasi peta' : 'Tambahkan lokasi ke peta'}</button>{locationMessage&&<small role="status">{locationMessage}</small>}</div>
          {field({ label: 'Nomor WhatsApp', placeholder: 'Nomor WhatsApp', value: contact, onChange: setContact, icon: 'phone', type: 'tel', autoComplete: 'tel' })}
        </>}
        {mode === 'forgot' && field({ label: 'Nomor WhatsApp atau email', placeholder: 'Nomor WhatsApp atau Email', value: contact, onChange: setContact, icon: 'mail', autoComplete: 'username' })}
        {mode === 'login' && !otpLogin && field({ label: 'Kata sandi', placeholder: 'Kata sandi', value: password, onChange: setPassword, icon: 'lock', type: 'password', autoComplete: 'current-password', passwordField: true })}
        {mode === 'register' && field({ label: 'Buat kata sandi', placeholder: 'Buat kata sandi (min. 8 karakter)', value: password, onChange: setPassword, icon: 'lock', type: 'password', autoComplete: 'new-password', passwordField: true })}
        {mode === 'login' && <div className="seller-auth-options">{otpLogin ? <button type="button" className="seller-auth-text-button" onClick={() => setOtpLogin(false)}>Masuk dengan kata sandi</button> : <span/>}<button type="button" className="seller-auth-text-button" onClick={() => onNavigate('/seller/forgot-password')}>Lupa kata sandi?</button></div>}
        <button type="submit" className="seller-auth-submit" disabled={busy}>{busy ? 'Memproses…' : mode === 'login' ? otpLogin ? 'Kirim Kode OTP' : 'Masuk' : mode === 'register' ? 'Daftar Sekarang' : 'Kirim Kode OTP'}</button>
      </form>
      {message && <p className="seller-auth-message" role="status">{message}</p>}
      {mode !== 'forgot' && <>
        <div className="seller-auth-divider"><span>atau</span></div>
        <button type="button" className="seller-auth-google" onClick={() => setMessage('Login Google belum tersedia untuk akun penjual demo.') }><b>G</b>{mode === 'register' ? 'Daftar dengan Google' : 'Masuk dengan Google'}</button>
        {mode === 'login' && <button type="button" className="seller-auth-whatsapp" onClick={() => setMessage('Login OTP WhatsApp belum dikonfigurasi. Gunakan nomor/email dan kata sandi.')}><span>▣</span> Masuk dengan OTP WhatsApp</button>}
      </>}
      <footer className="seller-auth-footer">
        {mode === 'login' && <>Belum punya akun? <button type="button" onClick={() => onNavigate('/seller/register')}>Daftar sekarang</button></>}
        {mode === 'register' && <>Sudah punya akun? <button type="button" onClick={() => onNavigate('/login/seller')}>Masuk di sini</button></>}
        {mode === 'forgot' && <>Ingat kata sandi Anda? <button type="button" onClick={() => onNavigate('/login/seller')}>Kembali ke Login</button></>}
      </footer>
    </section>
  </main>;
}
