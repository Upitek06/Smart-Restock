import '../assets/css/RoleSelectionPage.css';

const roles = [
  { id: 'factory', title: 'Pabrik', description: 'Pantau produksi, batch, dan jadwal pengiriman.', path: '/login/factory', icon: 'factory' },
  { id: 'seller', title: 'Penjual', description: 'Kelola stok warung, penjualan, dan pesanan.', path: '/login/seller', icon: 'seller' },
  { id: 'buyer', title: 'Pembeli', description: 'Cek kesegaran produk dan temukan warung terdekat.', path: '/login/buyer', icon: 'buyer' },
];

function RoleIcon({ name }) {
  const paths = {
    factory: <><path d="M3 21V9l6 3V9l6 3V5h6v16H3Z"/><path d="M7 16h2m3 0h2m3 0h2M17 8h1"/></>,
    seller: <><path d="M3 10h18l-2-6H5l-2 6ZM5 10v10h14V10M9 20v-6h6v6"/><path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"/></>,
    buyer: <><path d="M4 5h2l2.2 10.2a2 2 0 0 0 2 1.6h7.5a2 2 0 0 0 2-1.6L21 9H7"/><circle cx="10" cy="20" r="1"/><circle cx="18" cy="20" r="1"/></>,
  };
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function BrandMark() {
  return <span className="role-select-brand-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M20 4C11 4 6 7 5 13c-.4 3 1.5 5 4 4.5C14 16.5 18 11 20 4Z"/><path d="M4 21c2.5-5 6-9 11-12"/></svg></span>;
}

export default function RoleSelectionPage({ onNavigate }) {
  return <main className="role-select-page">
    <section className="role-select-shell">
      <header className="role-select-header"><BrandMark/><span>SegarTrack</span></header>
      <div className="role-select-copy"><span className="role-select-eyebrow">SELAMAT DATANG DI SEGARTRACK</span><h1>Masuk sebagai</h1><p>Pilih jenis akun untuk melanjutkan ke ruang kerja yang sesuai.</p></div>
      <div className="role-select-cards" aria-label="Pilihan role">
        {roles.map(role => <button key={role.id} type="button" className={`role-select-card role-select-${role.id}`} onClick={() => onNavigate(role.path)}>
          <span className="role-select-icon"><RoleIcon name={role.icon}/></span>
          <span className="role-select-card-copy"><strong>{role.title}</strong><small>{role.description}</small></span>
        </button>)}
      </div>
      <p className="role-select-footer">Pilih peran dahulu, lalu masuk dengan akunmu.</p>
    </section>
  </main>;
}
