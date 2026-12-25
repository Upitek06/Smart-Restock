import { BuyerIcon } from './BuyerUi.jsx';
import '../../assets/css/BuyerPages.css';

const nearby = [
  { name: 'Toko B, Babakan Raya', detail: 'Stok segar tersedia', distance: '0,6 km', type: 'near' },
  { name: 'Toko D', detail: 'Stok segar tersedia', distance: '1,4 km', type: 'mid' },
  { name: 'Toko E, Dramaga', detail: 'Stok segar tersedia', distance: '6,2 km', type: 'far' },
];

export default function BuyerDashboardPage({ onNavigate }) {
  return <main className="buyer-page buyer-dashboard-page">
    <header className="buyer-header"><a className="buyer-app-mark" href="/buyer" aria-label="Halaman produk"><BuyerIcon name="spark" size={12}/></a><b>Nama Aplikasi</b><span className="verified-pill"><i/> Terverifikasi</span></header>
    <section className="freshness-card"><div className="freshness-heading"><div><h1>Susu ini masih segar</h1><p>Susu pasteurisasi 250 ml</p></div><span className="freshness-icon"><BuyerIcon name="milk" size={14}/></span></div><div className="freshness-expiry"><div><span>BAIK SEBELUM</span><strong>30 DES</strong></div><span className="days-left"><BuyerIcon name="clock" size={10}/> 5 hari lagi</span></div></section>
    <section className="buyer-batch-info"><div><span>Dibuat</span><b>23 Des 2026</b></div><div><span>Kode batch</span><b>BCH-2626-03</b></div></section>
    <section className="manufacturer-card"><span className="manufacturer-icon"><BuyerIcon name="factory" size={13}/></span><div><small>Pabrik</small><b>Nama Pabrik, Bogor</b></div><span className="official-pill">Resmi</span></section>
    <section className="nearby-section"><div className="nearby-heading"><h2><BuyerIcon name="store" size={11}/> Tersedia di dekat sini</h2><span>3 lokasi</span></div><div className="nearby-list">{nearby.map(store => <button key={store.name} className="nearby-store" onClick={() => onNavigate('/buyer/assistant')}><span className={`store-pin ${store.type}`}><BuyerIcon name="pin" size={11}/></span><span className="nearby-copy"><b>{store.name}</b><small>{store.detail}</small></span><span className={`distance-pill ${store.type}`}>{store.distance}</span><BuyerIcon name="chevron" size={11}/></button>)}</div></section>
    <button className="buyer-tip" onClick={() => onNavigate('/buyer/assistant')}><span><BuyerIcon name="snow" size={14}/></span><small>Simpan di kulkas. Jika kemasan menggembung atau bocor, jangan diminum.</small></button>
    <button className="buyer-chat-fab" onClick={() => onNavigate('/buyer/assistant')}><BuyerIcon name="chat" size={14}/> Tanya asisten</button>
  </main>;
}
