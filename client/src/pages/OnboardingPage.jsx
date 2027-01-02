import { useState } from 'react';
import '../assets/css/OnboardingPage.css';

const steps = [
  {
    eyebrow: 'Kebutuhan usaha',
    title: 'Kendala stok apa yang paling sering terjadi?',
    description: 'Kami siapkan alur kerja sesuai kebutuhan Anda.',
    options: [
      { icon: 'box', tone: 'blue', title: 'Stok tiba-tiba kosong', description: 'Barang habis di rak sebelum sempat pesan ulang.' },
      { icon: 'scan', tone: 'purple', title: 'Sulit lacak batch dus', description: 'Tidak tahu batch mana yang cepat habis.' },
      { icon: 'truck', tone: 'orange', title: 'Koordinasi kirim manual', description: 'Masih chat satu per satu untuk atur armada.' },
      { icon: 'route', tone: 'green', title: 'Alur grosir belum rapi', description: 'Perlu sinkronisasi dari pabrik ke pengecer.' },
    ],
  },
  {
    eyebrow: 'Skala jaringan',
    title: 'Seberapa luas jaringan Anda?',
    description: 'Membantu menyesuaikan peta dan kapasitas ringkasan stok.',
    options: [
      { icon: 'map', tone: 'blue', title: '50+ titik lintas wilayah', description: 'Skala pabrik atau produsen utama.' },
      { icon: 'store', tone: 'orange', title: '11–50 mitra aktif', description: 'Gudang grosir atau rekan distribusi pabrik.' },
      { icon: 'shop', tone: 'green', title: '1–10 toko langsung', description: 'Penjualan langsung ke pembeli akhir.' },
    ],
  },
  {
    eyebrow: 'Jelajahi fitur',
    title: 'Fitur apa yang ingin dicoba duluan?',
    description: 'Setelah ini Anda bisa langsung memilih peran masuk.',
    options: [
      { icon: 'qr', tone: 'blue', title: 'Buat stiker QR dus', description: 'Cetak kode batch produk sebelum dikirim.' },
      { icon: 'calendar', tone: 'purple', title: 'Peta & jadwal armada', description: 'Pantau titik toko kritis dan rute kirim.' },
      { icon: 'box', tone: 'orange', title: 'Stok grosir & distribusi', description: 'Terima barang per batch dan salurkan ke pengecer.' },
      { icon: 'scan', tone: 'green', title: 'Pindai QR stok toko', description: 'Scan dus saat stok toko hampir habis.' },
    ],
  },
];

const roles = [
  { value: 'factory', icon: 'factory', title: 'Pabrik', tag: 'Produsen Utama', description: 'Kelola produksi, QR batch, dus, peta stok, & armada kirim.' },
  { value: 'seller', icon: 'store', title: 'Toko Grosir', tag: 'Rakitan Distribusi', description: 'Penjual yang berhubungan dengan pabrik & salurkan ke toko.' },
  { value: 'buyer', icon: 'shop', title: 'Toko Eceran', tag: 'Penjual ke Pembeli', description: 'Toko penjual langsung ke pembeli dengan pindai QR stok.' },
];

function Icon({ name, size = 16 }) {
  const drawings = {
    brand: <><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M8 8h8v8H8zM8 12h8M12 8v8"/></>,
    box: <><path d="m3 7 9-4 9 4v10l-9 4-9-4z"/><path d="m3 7 9 4 9-4M12 11v10M7.5 5l9 4"/></>,
    scan: <><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10M9 9v6m3-6v6m3-6v6"/></>,
    truck: <><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z"/><circle cx="7" cy="18" r="1.5"/><circle cx="18" cy="18" r="1.5"/></>,
    route: <><circle cx="6" cy="6" r="2"/><circle cx="18" cy="18" r="2"/><path d="M8 6h4a4 4 0 0 1 4 4v4a4 4 0 0 0 2 3M6 8v4a4 4 0 0 0 4 4h6"/></>,
    map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/><circle cx="12" cy="10" r="1.5"/></>,
    store: <><path d="M4 10h16v10H4zM3 10l2-6h14l2 6M8 20v-6h5v6M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/></>,
    shop: <><path d="M4 10h16v10H4zM3 10l2-6h14l2 6M8 20v-5h8v5M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/></>,
    qr: <><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v6h-2zM14 18h2v2h-2z"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18M8 14h3M8 17h7"/></>,
    factory: <><path d="M3 20V9l6 3V9l6 3V5h6v15zM7 16h2m3 0h2m3 0h2M15 8h2"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    back: <><path d="M19 12H5m7 7-7-7 7-7"/></>,
    next: <><path d="M5 12h14m-7-7 7 7-7 7"/></>,
    skip: <><path d="m5 5 9 7-9 7zM19 5v14"/></>,
  };
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{drawings[name]}</svg>;
}

export default function OnboardingPage({ onSkip, onChooseRole }) {
  const [step, setStep] = useState(0);
  const [selections, setSelections] = useState([0, 0, 0]);
  const [role, setRole] = useState('factory');
  const current = steps[step];
  const activeRole = roles.find(item => item.value === role) || roles[0];

  function chooseOption(index) {
    setSelections(previous => previous.map((value, currentStep) => currentStep === step ? index : value));
  }

  return (
    <main className="onboarding-page">
      <section className="onboarding-shell" aria-labelledby="onboarding-title">
        <header className="onboarding-header">
          <div className="onboarding-brand"><span className="onboarding-brand-mark"><Icon name="brand" size={16}/></span><b>JalurStok</b></div>
          <span className="onboarding-header-label">Pengenalan Awal</span>
          <button type="button" className="onboarding-header-skip" onClick={onSkip}>Lewati <Icon name="skip" size={12}/></button>
        </header>

        <section className="onboarding-desktop-welcome"><div><h1>Selamat Datang di JalurStok</h1><p>Jawab 3 pertanyaan singkat agar kami bisa menyiapkan alur kerja dan peran yang paling sesuai dengan operasional Anda.</p></div><span>● &nbsp;Langkah {step + 1} dari 4</span></section>

        <section className="onboarding-panel">
          <div className="onboarding-progress" aria-label={`Langkah ${step + 1} dari 4`}>
            <div className="onboarding-progress-copy"><span>Langkah {step + 1} dari 4</span><span>Pengenalan</span></div>
            <div className="onboarding-progress-track"><span style={{ width: `${((step + 1) / 4) * 100}%` }}/></div>
          </div>

          <section className="onboarding-content">
            {step < 3 ? <>
              <span className="onboarding-eyebrow">{current.eyebrow}</span>
              <h1 id="onboarding-title">{current.title}</h1>
              <p className="onboarding-description">{current.description}</p>
              <div className={`onboarding-options options-count-${current.options.length}`} role="radiogroup" aria-label={current.title}>
                {current.options.map((option, index) => <button type="button" key={option.title} role="radio" aria-checked={selections[step] === index} className={`onboarding-option ${selections[step] === index ? 'selected' : ''}`} onClick={() => chooseOption(index)}>
                  <span className={`onboarding-option-icon tone-${option.tone}`}><Icon name={option.icon} size={15}/></span>
                  <span className="onboarding-option-copy"><b>{option.title}</b><small>{option.description}</small></span>
                  <span className="onboarding-radio">{selections[step] === index && <Icon name="check" size={11}/>}</span>
                </button>)}
              </div>
            </> : <>
              <span className="onboarding-eyebrow onboarding-recommendation">Rekomendasi: {activeRole.title}</span>
              <h1 id="onboarding-title">Mulai dengan usaha Anda sebagai</h1>
              <p className="onboarding-description">Pilih peran Anda di rantai pasok JalurStok.</p>
              <div className="onboarding-options role-options" role="radiogroup" aria-label="Pilih peran usaha">
                {roles.map(item => <button type="button" key={item.value} role="radio" aria-checked={role === item.value} className={`onboarding-option role-option ${role === item.value ? 'selected' : ''}`} onClick={() => setRole(item.value)}>
                  <span className={`onboarding-option-icon tone-${item.value === 'factory' ? 'blue' : item.value === 'seller' ? 'orange' : 'green'}`}><Icon name={item.icon} size={15}/></span>
                  <span className="onboarding-option-copy"><span className="role-title-row"><b>{item.title}</b><small className="role-tag">{item.tag}</small></span><small>{item.description}</small></span>
                  <span className="onboarding-radio">{role === item.value && <Icon name="check" size={11}/>}</span>
                </button>)}
              </div>
            </>}
          </section>

          <footer className={`onboarding-footer ${step === 0 ? 'is-first-step' : ''}`}>
            <div className="onboarding-footer-start">
              {step === 0 ? <button className="onboarding-text-button" type="button" onClick={onSkip}>Lewati <Icon name="skip" size={12}/></button> : <button className="onboarding-text-button" type="button" onClick={() => setStep(value => value - 1)}><Icon name="back" size={12}/> Kembali</button>}
            </div>
            <span className="onboarding-desktop-note">Dapat diubah kapan saja nanti</span>
            {step < 3 ? <button className="onboarding-primary" type="button" onClick={() => setStep(value => value + 1)}>Lanjut <Icon name="next" size={13}/></button> : <button className="onboarding-primary onboarding-role-submit" type="button" onClick={() => onChooseRole(role)}>Masuk sebagai {activeRole.title} <Icon name="next" size={13}/></button>}
          </footer>
        </section>
      </section>
    </main>
  );
}
