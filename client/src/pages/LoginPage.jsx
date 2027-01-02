import { useState } from 'react';
import { useSignIn, useClerk } from '@clerk/clerk-react';
import '../assets/css/login.css';
import '../assets/css/LoginCharacter.css';
import loginCharacter from '../assets/images/Login.png';
import registerCharacter from '../assets/images/Register.png';
import forgotCharacter from '../assets/images/Lupa-password.png';
import resetCharacter from '../assets/images/Password-Baru.png';
import { post } from '../api.js';

const Icon = ({ name, size = 16 }) => {
  const paths = {
    leaf: <><path d='M20.5 3.5C12 3 5 6 4 12c-.5 3 1.7 5 4.5 4.5 5-.8 9-6.5 12-13Z'/><path d='M3 21c3-6 6-9 12-12'/></>,
    mail: <><rect x='3' y='5' width='18' height='14' rx='2'/><path d='m4 7 8 6 8-6'/></>,
    lock: <><rect x='4' y='10' width='16' height='11' rx='2'/><path d='M8 10V7a4 4 0 1 1 8 0v3'/></>,
    eye: <><path d='M2 12s3.5-6 10-6 10 6-3.5 6-10 6-10-6-10-6Z'/><circle cx='12' cy='12' r='2.5'/></>,
    back: <><path d='M19 12H5m7 7-7-7 7-7'/></>,
    person: <><circle cx='12' cy='8' r='3'/><path d='M5 20a7 7 0 0 1 14 0'/></>,
    check: <path d='m5 12 4 4L19 6'/>,
  };
  return <svg aria-hidden='true' width={size} height={size} viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.7' strokeLinecap='round' strokeLinejoin='round'>{paths[name]}</svg>;
};

function Brand() { return <div className='auth-brand'><span><Icon name='leaf' size={17}/></span> SegarTrack</div>; }
function GreenScene({ mode }) {
  const characterAssets = { login: loginCharacter, register: registerCharacter, forgot: forgotCharacter, reset: resetCharacter };
  return <div className={'auth-scene scene-' + mode} aria-hidden='true'><div className='scene-sun'/><i className='scene-leaf leaf-a'/><i className='scene-leaf leaf-b'/><i className='scene-leaf leaf-c'/><div className='scene-cloud cloud-a'/><div className='scene-cloud cloud-b'/><img className='character-image' src={characterAssets[mode] || loginCharacter} alt=''/><div className='scene-grass grass-a'/><div className='scene-grass grass-b'/></div>;
}

export default function LoginPage({ mode = 'login', role = 'factory', onNavigate, onLogin, onRegister }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [via, setVia] = useState('email');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [oauthLoading, setOauthLoading] = useState(false);
  const { signIn, setActive } = useSignIn();
  const { openSignIn } = useClerk();

  async function handleOAuthLogin(strategy) {
    setOauthLoading(true);
    setMessage('');
    try {
      await openSignIn({
        strategy: strategy === 'google' ? 'oauth_google' : 'oauth_apple',
        redirectUrl: window.location.origin + '/oauth-callback',
        redirectUrlComplete: window.location.origin + '/oauth-callback',
      });
    } catch (err) {
      setMessage(`Login ${strategy === 'google' ? 'Google' : 'Apple'} gagal: ${err.message}`);
      setOauthLoading(false);
    }
  }
  const configs = {
    login: { title: <>Masuk untuk cek<br/>kesegaran susu setiap hari.</>, card: 'Masuk', sub: 'Belum punya akun?', link: 'Daftar sekarang' },
    register: { title: <>Buat akun dan temukan<br/>stok segar terdekat.</>, card: 'Daftar', sub: 'Sudah punya akun?', link: 'Masuk' },
    forgot: { title: <>Atur ulang sandi tanpa repot.</>, card: 'Lupa Kata Sandi', sub: 'Sudah ingat kata sandi?', link: 'Masuk sekarang' },
    reset: { title: <>Amankan akunmu<br/>dengan sandi baru.</>, card: 'Buat Kata Sandi Baru' },
  };
  const config = configs[mode] || configs.login;

  async function submit(event) {
    event.preventDefault();
    setMessage('');
    setLoading(true);
    try {
      if (role === 'buyer') {
        if (mode === 'login') await onLogin?.({ email: email.trim(), password, role: 'PEMBELI' });
        else if (mode === 'register') await onRegister?.({ name: name.trim(), email: email.trim(), password });
        else if (mode === 'forgot') {
          const result = await post('/auth/buyer/forgot-password', { email: email.trim() });
          setMessage(result.message);
        } else {
          if (password !== confirm) { setMessage('Konfirmasi kata sandi belum sama.'); return; }
          const token = new URLSearchParams(window.location.search).get('token');
          await post('/auth/buyer/reset-password', { token, password });
          setMessage('Kata sandi berhasil diperbarui. Silakan masuk kembali.');
        }
      } else if (mode === 'login') {
        await onLogin?.({ email: email.trim(), password });
      } else if (mode === 'register') {
        setMessage('Akun berhasil dibuat. Silakan masuk untuk melanjutkan.');
      } else if (mode === 'forgot') {
        setMessage('Tautan reset sudah dikirim. Periksa email atau WhatsApp kamu.');
      } else {
        if (password !== confirm) { setMessage('Konfirmasi kata sandi belum sama.'); return; }
        setMessage('Kata sandi berhasil diperbarui. Silakan masuk kembali.');
      }
    } catch (err) {
      setMessage(err.message || 'Permintaan gagal. Coba lagi.');
    } finally {
      setLoading(false);
    }
  }

  const registerPath = role === 'buyer' ? '/register/buyer' : '/register';
  const forgotPath = role === 'buyer' ? '/forgot-password/buyer' : '/forgot-password';
  const loginPath = role === 'buyer' ? '/login/buyer' : '/login';

  const field = (label, value, setter, placeholder, type = 'text', icon = 'person', autoComplete) => <label className='auth-field'><span className='sr-only'>{label}</span><span className='field-icon'><Icon name={icon}/></span><input type={type} placeholder={placeholder} value={value} onChange={e => setter(e.target.value)} autoComplete={autoComplete} required minLength={type === 'password' ? 8 : undefined}/>{type === 'password' && <button type='button' className='field-eye' onClick={() => setShow(!show)} aria-label='Tampilkan kata sandi'><Icon name='eye'/></button>}</label>;

  return <main className='auth-page'><aside className='auth-desktop-intro'><Brand/><div className='desktop-intro-copy'><span>SEGARTRACK · TEMAN KESEHARIANMU</span><h2>Kesegaran susu,<br/><em>lebih mudah dipantau.</em></h2><p>Pindai kode QR untuk cek informasi produk dan temukan warung dengan stok segar di sekitarmu.</p><div className='desktop-benefits'><span><i>✓</i> Informasi kesegaran jelas</span><span><i>✓</i> Warung segar terdekat</span><span><i>✓</i> Riwayat botol tersimpan</span></div></div><div className='desktop-illustration'><GreenScene mode={mode}/><span>Segar sampai ke rumah.</span></div><small className='desktop-copyright'>© 2026 SegarTrack · Dibuat untuk keluarga Indonesia</small></aside><section className='auth-card'>
    <header className='auth-header'><Brand/>{mode === 'login' ? <button className='auth-back' onClick={() => onNavigate('/login')}><Icon name='back' size={12}/>Pilih peran</button> : <button className='auth-back' onClick={() => onNavigate(mode === 'reset' ? forgotPath : loginPath)}><Icon name='back' size={12}/>{mode === 'reset' ? 'Kembali' : 'Masuk'}</button>}</header>
    <h1 className='auth-heading'>{config.title}</h1><GreenScene mode={mode}/>
    <section className='auth-form-card'><div className='auth-notch'/><h2>{config.card}</h2>
      {mode === 'forgot' && <> <p>Pilih cara pemulihan akun untuk menerima tautan atau kode verifikasi.</p><div className='recovery-tabs'><button type='button' className={via === 'email' ? 'selected' : ''} onClick={() => setVia('email')}>✉ Via Email</button><button type='button' className={via === 'whatsapp' ? 'selected' : ''} onClick={() => setVia('whatsapp')}>▣ Via WhatsApp / HP</button></div></>}
      {mode === 'reset' && <p>Gunakan kombinasi huruf dan angka yang mudah diingat.</p>}
      <form onSubmit={submit}>
        {mode === 'register' && field('Nama lengkap', name, setName, 'Nama lengkap', 'text', 'person', 'name')}
        {(mode === 'login' || mode === 'register' || mode === 'forgot') && field(via === 'whatsapp' && mode === 'forgot' ? 'Nomor HP' : 'Email', email, setEmail, via === 'whatsapp' && mode === 'forgot' ? '08xx xxxx xxxx' : 'nama@email.com', via === 'whatsapp' && mode === 'forgot' ? 'tel' : 'email', 'mail', mode === 'login' ? 'username' : 'email')}
        {(mode === 'login' || mode === 'register' || mode === 'reset') && field(mode === 'reset' ? 'Kata sandi baru' : 'Kata sandi', password, setPassword, mode === 'reset' ? 'Kata sandi baru' : 'Kata sandi', show ? 'text' : 'password', 'lock', mode === 'login' ? 'current-password' : 'new-password')}
        {mode === 'reset' && <div className='password-hint'><span>Min. 8 karakter</span><span>Huruf & angka</span><small>Belum diisi</small></div>}
        {mode === 'reset' && field('Ulangi kata sandi baru', confirm, setConfirm, 'Ulangi kata sandi baru', show ? 'text' : 'password', 'lock', 'new-password')}
        {mode === 'login' && <div className='auth-options'><label><input type='checkbox'/> Ingat saya</label><button type='button' className='auth-text-link' onClick={() => onNavigate(forgotPath)}>Lupa kata sandi?</button></div>}
        {mode === 'register' && <label className='auth-check'><input type='checkbox' required/> Saya setuju syarat & ketentuan</label>}
        <button className='auth-submit' type='submit' disabled={loading}>{mode === 'login' ? loading ? 'Memproses...' : 'Masuk' : mode === 'register' ? 'Buat Akun' : mode === 'forgot' ? 'Kirim Tautan Reset' : 'Simpan Kata Sandi'}</button>
      </form>
      {message && <div className='auth-message' role='status'>{message}</div>}
      {config.sub && <div className='auth-switch'>{config.sub} <button className='auth-text-link' onClick={() => onNavigate(mode === 'login' ? registerPath : loginPath)}>{config.link}</button></div>}
      {mode === 'login' && <> <div className='auth-divider'>Atau lanjutkan dengan</div><div className='social-row'><button type='button' className={oauthLoading ? 'loading' : ''} onClick={() => handleOAuthLogin('apple')} disabled={oauthLoading}>● Apple</button><button type='button' className={oauthLoading ? 'loading' : ''} onClick={() => handleOAuthLogin('google')} disabled={oauthLoading}><b>G</b> Google</button></div></>}
    </section>
  </section></main>;
}