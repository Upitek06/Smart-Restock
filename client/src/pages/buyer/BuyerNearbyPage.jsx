import { useEffect, useState } from 'react';
import { get } from '../../api.js';
import { BuyerIcon } from './BuyerUi.jsx';
import BuyerBottomNav from './BuyerBottomNav.jsx';
import '../../assets/css/BuyerApp.css';

function meters(value) { return value < 1000 ? `${value} m` : `${(value / 1000).toFixed(1)} km`; }

export default function BuyerNearbyPage({ onNavigate }) {
  const [stores, setStores] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [message, setMessage] = useState('Mengambil lokasi perangkat…');
  const [busy, setBusy] = useState(false);

  async function loadAt(lat, lon) {
    setBusy(true);
    try {
      const { stores: found } = await get(`/stores/nearby?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`);
      setStores(found); setSelectedId(found[0]?.id ?? null); setMessage(found.length ? '' : 'Belum ada toko terdaftar di sekitar lokasi.');
    } catch (error) { setMessage(error.message || 'Daftar toko gagal dimuat.'); }
    finally { setBusy(false); }
  }

  function locate() {
    if (!navigator.geolocation) { setMessage('Browser ini tidak menyediakan lokasi.'); return; }
    setMessage('Mengambil lokasi perangkat…');
    navigator.geolocation.getCurrentPosition(
      position => loadAt(position.coords.latitude, position.coords.longitude),
      error => setMessage(error.code === 1 ? 'Izin lokasi ditolak. Izinkan akses lokasi untuk melihat toko terdekat.' : 'Lokasi tidak tersedia. Coba lagi.'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 },
    );
  }
  useEffect(() => { locate(); }, []);
  const selected = stores.find(store => store.id === selectedId) || stores[0];

  return <main className="buyer-app-page nearby-page">
    <header className="nearby-top"><button onClick={() => onNavigate('/buyer')}>‹</button><b>Warung Segar</b><button onClick={locate} disabled={busy}>⌖ Perbarui</button></header>
    <div className="nearby-map"><div className="map-road road-one"/><div className="map-road road-two"/><div className="map-road road-three"/><div className="map-block block-one"/><div className="map-block block-two"/><div className="map-block block-three"/>{stores.map((store,index)=><button key={store.id} className={`map-marker ${store.free_stock>0?'green':'orange'}`} style={{left:`${20+(index%3)*28}%`,top:`${24+(index%4)*15}%`}} onClick={()=>setSelectedId(store.id)}><span>●</span>{store.name} · {meters(store.distance_m)}</button>)}<div className="map-user-pin">●</div></div>
    <div className="map-store-sheet"><div className="sheet-grip"/>{message&&<p role="status">{message}</p>}<div className="map-store-cards">{stores.slice(0,3).map(store=><button key={store.id} onClick={()=>setSelectedId(store.id)}><b className={store.free_stock?'green':'orange'}>{meters(store.distance_m)}</b><small>{store.name}</small><em>{store.free_stock} unit tersedia</em></button>)}</div>{selected&&<><h2>{selected.name}</h2><p>{meters(selected.distance_m)} · {selected.free_stock} unit tercatat</p><button className="map-scan" onClick={()=>onNavigate('/buyer/scan')}><BuyerIcon name="spark" size={12}/> Pindai Produk</button></>}{!stores.length&&<button className="map-scan" onClick={locate} disabled={busy}>Coba ambil lokasi lagi</button>}</div>
    <BuyerBottomNav active="nearby" onNavigate={onNavigate}/>
  </main>;
}
