import { BuyerIcon } from './BuyerUi.jsx';
import BuyerBottomNav from './BuyerBottomNav.jsx';
import '../../assets/css/BuyerApp.css';

const stock = [{name:'Warung Pak Budi',distance:'120 m',type:'green',detail:'14 botol baru'},{name:'Toko Maju Jaya',distance:'280 m',type:'orange',detail:'9 botol baru'}];

export default function BuyerDashboardPage({ onNavigate }) {
  return <main className="buyer-app-page buyer-home-page">
    <header className="buyer-home-header"><div><b>SegarTrack</b><small>Halo, Sari</small></div><button className="header-round" aria-label="Notifikasi" onClick={()=>onNavigate('/buyer/notifications')}>♧</button><button className="profile-dot" onClick={()=>onNavigate('/buyer/settings')}>S</button></header>
    <section className="buyer-hero"><span className="hero-tag"><BuyerIcon name="check" size={10}/> Pindai Cepat</span><h1>Cek kesegaran susu sebelum minum</h1><p>Arahkan kamera ke kode QR pada tutup atau label botol.</p><button onClick={()=>onNavigate('/buyer/scan')}><BuyerIcon name="spark" size={12}/> Pindai QR Sekarang</button><span className="hero-decoration">✳</span></section>
    <section className="buyer-summary-grid"><button onClick={()=>onNavigate('/buyer/scan')}><span className="summary-icon green"><BuyerIcon name="milk" size={12}/></span><small>3 botol</small><b>Stok di Kulkas</b><em>2 masih segar</em></button><button onClick={()=>onNavigate('/buyer/nearby')}><span className="summary-icon orange"><BuyerIcon name="store" size={12}/></span><small>120 m</small><b>Warung Terdekat</b><em>Stok pagi tersedia</em></button></section>
    <section className="buyer-home-section"><div className="home-section-title"><b>Riwayat Cek Terakhir</b><button onClick={()=>onNavigate('/buyer/scan')}>Semua</button></div><article className="history-row"><span className="history-icon green"><BuyerIcon name="milk" size={13}/></span><div><b>Susu Pasteurisasi 250 ml</b><small>Warung Pak Budi · Baik s/d 30 Des</small></div><strong className="fresh-badge">Segar</strong></article><article className="history-row"><span className="history-icon orange"><BuyerIcon name="milk" size={13}/></span><div><b>Susu Cokelat Segar 250 ml</b><small>Kios Bu Ani · Baik s/d 28 Des</small></div><strong className="soon-badge">Segera</strong></article></section>
    <section className="buyer-home-section stock-section"><div className="home-section-title"><b>Stok Segar di Sekitarmu</b></div>{stock.map(item=><button className="stock-row" key={item.name} onClick={()=>onNavigate('/buyer/nearby')}><i className={item.type}/><span><b>{item.name}</b><small>{item.distance} · {item.detail}</small></span><em>Buka</em></button>)}</section>
    <BuyerBottomNav active="home" onNavigate={onNavigate}/>
  </main>;
}
