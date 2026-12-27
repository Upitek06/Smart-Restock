import { useState } from 'react';
import { BuyerIcon } from './BuyerUi.jsx';
import BuyerBottomNav from './BuyerBottomNav.jsx';
import '../../assets/css/BuyerApp.css';

const nearbyStores = [
  { name: 'Warung Pak Budi', distance: '120 m', type: 'green', x: '28%', y: '31%' },
  { name: 'Toko Maju Jaya', distance: '280 m', type: 'orange', x: '72%', y: '45%' },
  { name: 'Kios Bu Ani', distance: '410 m', type: 'orange', x: '50%', y: '69%' },
];

export default function BuyerNearbyPage({ onNavigate }) {
  const [filter, setFilter] = useState('Semua');
  return <main className="buyer-app-page nearby-page">
    <header className="nearby-top"><button onClick={() => onNavigate('/buyer')}>‹</button><b>Warung Segar</b><button onClick={() => setFilter(filter === 'Semua' ? 'Buka' : 'Semua')}>☷ {filter}</button></header>
    <div className="nearby-map"><div className="map-road road-one"/><div className="map-road road-two"/><div className="map-road road-three"/><div className="map-block block-one"/><div className="map-block block-two"/><div className="map-block block-three"/>{nearbyStores.map(store => <button key={store.name} className={`map-marker ${store.type}`} style={{ left: store.x, top: store.y }} onClick={() => setFilter(store.name)}><span>●</span>{store.name} · {store.distance}</button>)}<div className="map-user-pin">●</div></div>
    <div className="map-store-sheet"><div className="sheet-grip"/><div className="map-store-cards">{nearbyStores.map((store, index) => <div key={store.name}><b className={store.type}>{store.distance}</b><small>{store.name}</small><em>{index === 0 ? '14 botol' : '9 botol'} tersedia</em></div>)}</div><button className="recommendation" onClick={() => setFilter('Rekomendasi')}>✳ Rekomendasi · Kirim Pagi 06.30</button><h2>Warung Pak Budi</h2><p>120 m · 14 botol susu pasteurisasi segar tersedia</p><button className="map-scan" onClick={() => onNavigate('/buyer/scan')}><BuyerIcon name="spark" size={12}/> Pindai Botol di Warung Ini</button></div>
    <BuyerBottomNav active="nearby" onNavigate={onNavigate}/>
  </main>;
}
