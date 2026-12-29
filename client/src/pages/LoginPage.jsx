import { useState } from 'react';
import '../assets/css/login.css';
import '../assets/css/LoginCharacter.css';
import '../assets/css/BuyerAuth.css';
import loginCharacter from '../assets/images/Login.png';
import registerCharacter from '../assets/images/Register.png';
import forgotCharacter from '../assets/images/Lupa-password.png';
import resetCharacter from '../assets/images/Password-Baru.png';
import { post } from '../api.js';

const Icon = ({ name, size = 16 }) => {
  const paths = {
    leaf: <><path d="M20.5 3.5C12 3 5 6 4 12c-.5 3 1.7 5 4.5 4.5 5-.8 9-6.5 12-13Z"/><path d="M3 21c3-6 6-9 12-12"/></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></>,
    lock: <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/></>,
    eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/></>,
    back: <><path d="M19 12H5m7 7-7-7 7-7"/></>,
    person: <><circle cx="12" cy="8" r="3"/><path d="M5 20a7 7 0 0 1 14 0"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
};

function Brand() { return <div className="auth-brand"><span><Icon name="leaf" size={17}/></span> SegarTrack</div>; }
function GreenScene({ mode }) {
  const characterAssets = { login: loginCharacter, register: registerCharacter, forgot: forgotCharacter, reset: resetCharacter };
  return <div className={`auth-scene scene-${mode}`} aria-hidden="true"><div className="scene-sun"/><i className="scene-leaf leaf-a"/><i className="scene-leaf leaf-b"/><i className="scene-leaf leaf-c"/><div className="scene-cloud cloud-a"/><div className="scene-cloud cloud-b"/><img className="character-image" src={characterAssets[mode] || loginCharacter} alt=""/><div className="scene-grass grass-a"/><div className="scene-grass grass-b"/></div>;
}

export default function LoginPage({ mode = 'login', role = 'factory', onNavigate, onLogin, onRegister }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [via, setVia] = useState('email');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const configs = {
    login: { title: <>Masuk untuk cek<br/>kesegaran susu setiap hari.</>, card: 'Masuk', sub: 'Belum punya akun?', link: 'Daftar sekarang' },
    register: { title: <>Buat akun dan temukan<br/>stok segar terdekat.</>, card: 'Daftar', sub: 'Sudah punya akun?', link: 'Masuk' },
    forgot: { title: <>Atur ulang sandi tanpa repot.</>, card: 'Lupa Kata Sandi', sub: 'Sudah ingat kata sandi?', link: 'Masuk sekarang' },
    reset: { title: <>Amankan akunmu<br/>dengan sandi baru.</>, card: 'Buat Kata Sandi Baru' },
  };
  const config = configs[mode] || configs.login;
  const strength = password.length === 0 ? 0 : password.length < 8 ? 1 : /[A-Za-z]/.test(password) && /\d/.test(password) && /[^A-Za-z0-9]/.test(password) ? 3 : /[A-Za-z]/.test(password) && /\d/.test(password) ? 2 : 1;
  const strengthLabel = ['Belum diisi', 'Lemah', 'Cukup', 'Kuat'][strength];
  const submit = async (event) => {
    event.preventDefault();
    setMessage('');
    setSubmitting(true);
    try {
      if (role === 'buyer') {
        if (mode === 'login') await onLogin({ email, password });
        else if (mode === 'register') await onRegister({ name, email, password });
        else if (mode === 'forgot') {
          const result = await post('/auth/buyer/forgot-password', { email });
          setMessage(result.message);
        } else if (password !== confirm) setMessage('Konfirmasi kata sandi belum sama.');
        else {
          const token = new URLSearchParams(window.location.search).get('token');
          await post('/auth/buyer/reset-password', { token, password });
          setMessage('Kata sandi berhasil diperbarui. Silakan masuk kembali.');
        }
      } else if (mode === 'login') {
        await onLogin({ email, password, role: role === 'seller' ? 'TOKO' : 'PABRIK' });
      } else if (mode === 'register') setMessage('Pendaftaran mandiri belum tersedia. Hubungi administrator.');
      else if (mode === 'forgot') setMessage('Pemulihan akun belum tersedia. Hubungi administrator.');
      else if (password !== confirm) setMessage('Konfirmasi kata sandi belum sama.');
      else setMessage('Silakan masuk kembali dengan kata sandi baru.');
    } catch (error) {
      setMessage(error?.message || 'Permintaan gagal. Coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };
  const field = (label, value, setter, placeholder, type = 'text', icon = 'person', autoComplete) => {
    const isPassword = type === 'password' || /kata sandi/i.test(label);
    return <label className="auth-field"><span className="sr-only">{label}</span><span className="field-icon"><Icon name={icon}/></span><input type={isPassword ? (show ? 'text' : 'password') : type} placeholder={placeholder} value={value} onChange={e => setter(e.target.value)} autoComplete={autoComplete} required minLength={isPassword ? 8 : undefined}/>{isPassword && <button type="button" className="field-eye" onClick={() => setShow(!show)} aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}><Icon name="eye"/></button>}</label>;
  };
  if (role === 'buyer') {
    const buyerCopy = {
      login: {
        title: <>Masuk untuk cek<br/>kesegaran susu setiap hari.</>,
        description: 'Pantau masa segar botol di kulkas rumah, cek keaslian kode QR produksi pagi, dan temukan stok terbaru di warung sekitar.',
        status: ['Batch Pagi 05.30 WIB • Peternakan Lembang', '4°C Terjaga'],
        features: [['⌘', 'Verifikasi QR', 'Cek jam perah & batas minum.'], ['▦', 'Pengingat Kulkas', 'Notifikasi H-1 pukul 08.00.'], ['⌖', 'Warung Terdekat', 'Pantau stok mulai 120 m.']],
      },
      register: {
        title: <>Buat akun dan temukan<br/>stok segar terdekat.</>,
        description: 'Daftar sekali untuk mencatat botol susu di kulkas atau freezer rumah, menerima pengingat harian, dan melihat stok warung sekitar.',
        status: ['Batch Pagi 05.30 WIB • Peternakan Lembang', 'Segar Terjaga'],
        features: [['⌘', 'Verifikasi QR', 'Cek jam perah & batas minum.'], ['▦', 'Catat Kulkas', 'Pantau stok di kulkas & freezer.'], ['⌖', 'Warung Terdekat', 'Pantau stok mulai 120 m.']],
      },
      forgot: {
        title: <>Atur ulang sandi tanpa repot.</>,
        description: 'Pulihkan akses akun melalui tautan yang dikirim ke email terdaftar.',
        status: ['Tautan pemulihan melalui email', 'Berlaku 15 menit'],
        features: [['✉', 'Tautan Email', 'Dikirim jika layanan email aktif.'], ['◷', 'Satu Kali Pakai', 'Kedaluwarsa setelah 15 menit.'], ['▤', 'Akun Tetap Aman', 'Email akun tidak ditampilkan.']],
      },
      reset: {
        title: <>Amankan akunmu<br/>dengan sandi baru.</>,
        description: 'Buat kata sandi baru minimal 8 karakter dengan kombinasi huruf dan angka sebelum masuk kembali ke beranda web.',
        status: ['Pembaruan Keamanan Akun Pembeli', 'Terenkripsi'],
        features: [['▦', 'Min. 8 Karakter', 'Panjang minimum kata sandi.'], ['◉', 'Cek Otomatis', 'Lihat kekuatan kata sandi.'], ['▣', 'Perbarui Akun', 'Gunakan kata sandi baru saat masuk.']],
      },
    };
    const copy = buyerCopy[mode] || buyerCopy.login;
    const loginPath = '/login/buyer';
    const registerPath = '/register/buyer';
    const forgotPath = '/forgot-password/buyer';
    const buyerField = (label, value, setter, placeholder, type = 'text', icon = 'person', autoComplete) => <div className="buyer-auth-field-group"><span>{label}</span>{field(label, value, setter, placeholder, type, icon, autoComplete)}</div>;

    return <main className="auth-page buyer-auth-page">
      <aside className="buyer-auth-intro">
        <i className="buyer-auth-cloud buyer-auth-cloud-a"/><i className="buyer-auth-cloud buyer-auth-cloud-b"/>
        <div className="buyer-auth-brand"><Brand/><small>Pelacak Kesegaran Susu Harian</small></div>
        <div className="buyer-auth-copy"><h1>{copy.title}</h1><p>{copy.description}</p></div>
        <div className="buyer-auth-art"><GreenScene mode={mode}/></div>
        <div className="buyer-auth-status"><span><i/> {copy.status[0]}</span><b>{copy.status[1]}</b></div>
        <div className="buyer-auth-features">{copy.features.map(([icon, title, detail]) => <article key={title}><span>{icon}</span><b>{title}</b><small>{detail}</small></article>)}</div>
        <i className="buyer-auth-leaf"/>
      </aside>
      <section className={`buyer-auth-panel buyer-auth-panel-${mode}`}>
        <div className="buyer-auth-card">
          {mode === 'login' && <span className="buyer-auth-badge"><i/> Portal Web Pembeli</span>}
          {mode === 'register' && <span className="buyer-auth-badge"><i/> Portal Web Pembeli</span>}
          {(mode === 'forgot' || mode === 'reset') && <button className="buyer-auth-back" type="button" onClick={() => onNavigate(mode === 'reset' ? forgotPath : loginPath)}><Icon name="back" size={12}/>{mode === 'reset' ? 'Kembali' : 'Kembali ke Masuk'}</button>}
          <h2>{config.card === 'Masuk' ? 'Masuk Akun' : config.card === 'Daftar' ? 'Daftar Akun' : config.card}</h2>
          {mode === 'login' && <p className="buyer-auth-subline">Belum punya akun? <button type="button" onClick={() => onNavigate(registerPath)}>Daftar sekarang</button></p>}
          {mode === 'register' && <p className="buyer-auth-subline">Sudah punya akun? <button type="button" onClick={() => onNavigate(loginPath)}>Masuk sekarang</button></p>}
          {mode === 'forgot' && <p className="buyer-auth-description">Pilih cara pemulihan akun untuk menerima tautan atau kode verifikasi.</p>}
          {mode === 'reset' && <p className="buyer-auth-description">Gunakan kombinasi huruf dan angka yang mudah diingat.</p>}
          <form className="buyer-auth-form" onSubmit={submit}>
            {mode === 'register' && buyerField('Nama Lengkap', name, setName, 'Nama lengkap', 'text', 'person', 'name')}
            {(mode === 'login' || mode === 'register') && buyerField(mode === 'login' ? 'Email atau Nomor HP' : 'Email', email, setEmail, mode === 'login' ? 'sari.wulandari@email.com' : 'nama@email.com', mode === 'login' ? 'text' : 'email', 'mail', mode === 'login' ? 'username' : 'email')}
            {mode === 'forgot' && <>
              {buyerField('Alamat Email Terdaftar', email, setEmail, 'nama@email.com', 'email', 'mail', 'email')}
              <div className="buyer-auth-notice">Tautan dikirim melalui email dan berlaku selama 15 menit. Pemulihan tidak aktif jika layanan email belum dikonfigurasi.</div>
            </>}
            {(mode === 'login' || mode === 'register') && buyerField(mode === 'login' ? 'Kata Sandi' : 'Buat Kata Sandi', password, setPassword, mode === 'login' ? '••••••••' : 'Minimal 8 karakter', 'password', 'lock', mode === 'login' ? 'current-password' : 'new-password')}
            {mode === 'reset' && <>
              {buyerField('Kata Sandi Baru', password, setPassword, 'Kata sandi baru', 'password', 'lock', 'new-password')}
              <div className={`buyer-auth-strength strength-${strength}`}><i/><i/><i/><small>{strengthLabel}</small></div>
              <div className="buyer-auth-password-hints"><span>◉ Min. 8 karakter</span><span>◉ Huruf & angka</span></div>
              {buyerField('Konfirmasi Kata Sandi', confirm, setConfirm, 'Ulangi kata sandi baru', 'password', 'lock', 'new-password')}
            </>}
            {mode === 'login' && <div className="buyer-auth-options"><label><input type="checkbox"/> Ingat saya</label><button type="button" onClick={() => onNavigate(forgotPath)}>Lupa kata sandi?</button></div>}
            {mode === 'register' && <label className="buyer-auth-check"><input type="checkbox" required/> Saya setuju syarat & ketentuan</label>}
            <button className="buyer-auth-submit" type="submit" disabled={submitting} aria-busy={submitting}>{submitting ? 'Memproses…' : mode === 'login' ? 'Masuk ke Beranda' : mode === 'register' ? 'Buat Akun Pembeli' : mode === 'forgot' ? 'Kirim Tautan Reset' : 'Simpan Kata Sandi'} <span>→</span></button>
          </form>
          {message && <div className="buyer-auth-message" role="status">{message}</div>}
          {mode === 'forgot' && <div className="buyer-auth-footer">Sudah ingat kata sandi? <button type="button" onClick={() => onNavigate(loginPath)}>Masuk sekarang</button></div>}
          {mode === 'login' && <><div className="buyer-auth-divider">Atau lanjutkan dengan</div><div className="buyer-auth-social"><button type="button" onClick={() => setMessage('Login Apple belum tersedia untuk akun demo ini.')}><b>●</b> Apple</button><button type="button" onClick={() => setMessage('Login Google belum tersedia untuk akun demo ini.')}><b>G</b> Google</button></div></>}
        </div>
      </section>
    </main>;
  }
  return <main className="auth-page"><aside className="auth-desktop-intro"><Brand/><div className="desktop-intro-copy"><span>SEGARTRACK · TEMAN KESEHARIANMU</span><h2>Kesegaran susu,<br/><em>lebih mudah dipantau.</em></h2><p>Pindai kode QR untuk cek informasi produk dan temukan warung dengan stok segar di sekitarmu.</p><div className="desktop-benefits"><span><i>✓</i> Informasi kesegaran jelas</span><span><i>✓</i> Warung segar terdekat</span><span><i>✓</i> Riwayat botol tersimpan</span></div></div><div className="desktop-illustration"><GreenScene mode={mode}/><span>Segar sampai ke rumah.</span></div><small className="desktop-copyright">© 2026 SegarTrack · Dibuat untuk keluarga Indonesia</small></aside><section className="auth-card">
    <header className="auth-header"><Brand/>{mode === 'login' ? <button className="auth-back" onClick={() => onNavigate('/login')}><Icon name="back" size={12}/>Pilih peran</button> : <button className="auth-back" onClick={() => onNavigate(mode === 'reset' ? '/forgot-password' : '/login')}><Icon name="back" size={12}/>{mode === 'reset' ? 'Kembali' : 'Masuk'}</button>}</header>
    <h1 className="auth-heading">{config.title}</h1><GreenScene mode={mode}/>
    <section className="auth-form-card"><div className="auth-notch"/><h2>{config.card}</h2>
      {mode === 'forgot' && <><p>Pilih cara pemulihan akun untuk menerima tautan atau kode verifikasi.</p><div className="recovery-tabs"><button type="button" className={via === 'email' ? 'selected' : ''} onClick={() => setVia('email')}>✉ Via Email</button><button type="button" className={via === 'whatsapp' ? 'selected' : ''} onClick={() => setVia('whatsapp')}>▣ Via WhatsApp / HP</button></div></>}
      {mode === 'reset' && <p>Gunakan kombinasi huruf dan angka yang mudah diingat.</p>}
      <form onSubmit={submit}>
        {mode === 'register' && field('Nama lengkap', name, setName, 'Nama lengkap', 'text', 'person', 'name')}
        {(mode === 'login' || mode === 'register' || mode === 'forgot') && field(via === 'whatsapp' && mode === 'forgot' ? 'Nomor HP' : 'Email', email, setEmail, via === 'whatsapp' && mode === 'forgot' ? '08xx xxxx xxxx' : 'nama@email.com', via === 'whatsapp' && mode === 'forgot' ? 'tel' : 'email', 'mail', mode === 'login' ? 'username' : 'email')}
        {(mode === 'login' || mode === 'register' || mode === 'reset') && field(mode === 'reset' ? 'Kata sandi baru' : 'Kata sandi', password, setPassword, mode === 'reset' ? 'Kata sandi baru' : 'Kata sandi', show ? 'text' : 'password', 'lock', mode === 'login' ? 'current-password' : 'new-password')}
        {mode === 'reset' && <div className="password-hint"><span>Min. 8 karakter</span><span>Huruf & angka</span><small>Belum diisi</small></div>}
        {mode === 'reset' && field('Ulangi kata sandi baru', confirm, setConfirm, 'Ulangi kata sandi baru', show ? 'text' : 'password', 'lock', 'new-password')}
        {mode === 'login' && <div className="auth-options"><label><input type="checkbox"/> Ingat saya</label><button type="button" className="auth-text-link" onClick={() => onNavigate('/forgot-password')}>Lupa kata sandi?</button></div>}
        {mode === 'register' && <label className="auth-check"><input type="checkbox" required/> Saya setuju syarat & ketentuan</label>}
        <button className="auth-submit" type="submit">{mode === 'login' ? 'Masuk' : mode === 'register' ? 'Buat Akun' : mode === 'forgot' ? 'Kirim Tautan Reset' : 'Simpan Kata Sandi'}</button>
      </form>
      {message && <div className="auth-message" role="status">{message}</div>}
      {config.sub && <div className="auth-switch">{config.sub} <button className="auth-text-link" onClick={() => onNavigate(mode === 'login' ? '/register' : '/login')}>{config.link}</button></div>}
      {mode === 'login' && <><div className="auth-divider">Atau lanjutkan dengan</div><div className="social-row"><button type="button" onClick={() => setMessage('Login Apple belum tersedia untuk akun demo ini.')}>● Apple</button><button type="button" onClick={() => setMessage('Login Google belum tersedia untuk akun demo ini.')}><b>G</b> Google</button></div></>}
    </section>
  </section></main>;
}
