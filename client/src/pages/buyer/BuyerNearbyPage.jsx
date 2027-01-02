import { useEffect, useMemo, useState } from 'react';
import { get, patch as patchApi } from '../../api.js';
import { BuyerIcon } from './BuyerUi.jsx';
import BuyerBottomNav from './BuyerBottomNav.jsx';
import BuyerDesktopSidebar from './BuyerDesktopSidebar.jsx';
import '../../assets/css/BuyerApp.css';

const distanceLabel = (meters) => meters < 1000 ? `${meters} m` : `${(meters / 1000).toFixed(1)} km`;

export default function BuyerNearbyPage({ onNavigate, onLogout, user }) {
  const [filter, setFilter] = useState('Semua');
  const [stores, setStores] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [location, setLocation] = useState(user?.home_lat != null ? { lat: user.home_lat, lon: user.home_lon } : null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function loadStores(coords, openOnly = filter === 'Buka') {
    if (!coords) return;
    setLoading(true);
    try {
      const query = new URLSearchParams({ lat: String(coords.lat), lon: String(coords.lon), open: String(openOnly) });
      const data = await get(`/buyer/nearby?${query}`);
      setStores(data.stores);
      setSelectedId((current) => data.stores.some((store) => store.id === current) ? current : data.stores[0]?.id ?? null);
      setError('');
    } catch (reason) {
      setError(reason.message || 'Warung sekitar belum dapat dimuat.');
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    if (location) loadStores(location, false);
  }, []);

  const selectedStore = stores.find((store) => store.id === selectedId) || null;
  const positions = useMemo(() => {
    if (!stores.length) return {};
    const lats = stores.map((store) => store.lat);
    const lons = stores.map((store) => store.lon);
    const minLat = Math.min(...lats), maxLat = Math.max(...lats);
    const minLon = Math.min(...lons), maxLon = Math.max(...lons);
    return Object.fromEntries(stores.map((store) => [store.id, {
      left: `${maxLon === minLon ? 50 : 12 + ((store.lon - minLon) / (maxLon - minLon)) * 76}%`,
      top: `${maxLat === minLat ? 50 : 15 + ((maxLat - store.lat) / (maxLat - minLat)) * 70}%`,
    }]));
  }, [stores]);

  function useMyLocation() {
    if (!navigator.geolocation) {
      setError('Browser ini tidak menyediakan akses lokasi. Aktifkan lokasi di perangkat yang mendukung untuk melihat warung sekitar.');
      return;
    }
    setLoading(true);
    navigator.geolocation.getCurrentPosition(async ({ coords }) => {
      const next = { lat: coords.latitude, lon: coords.longitude };
      setLocation(next);
      try {
        await patchApi('/buyer/location', next);
        setFilter('Semua');
        await loadStores(next, false);
      } catch (reason) {
        setError(reason.message || 'Lokasi belum dapat disimpan.');
        setLoading(false);
      }
    }, () => {
      setError('Izin lokasi belum diberikan. Izinkan akses lokasi untuk melihat warung sekitar.');
      setLoading(false);
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 });
  }

  async function toggleOpen() {
    const next = filter === 'Semua' ? 'Buka' : 'Semua';
    setFilter(next);
    await loadStores(location, next === 'Buka');
  }

  return <main className="buyer-app-page nearby-page">
    <BuyerDesktopSidebar active="nearby" onNavigate={onNavigate} onLogout={onLogout} user={user}/>
    <div className="buyer-desktop-content nearby-desktop-content">
      <header className="buyer-desktop-topbar"><div><h1>Warung Segar</h1><p>Daftar berdasarkan jarak dari lokasimu</p></div><button type="button" onClick={toggleOpen}>☷ {filter === 'Semua' ? 'Tampilkan yang buka' : 'Tampilkan semua'}</button></header>
      <div className="nearby-content">
        <header className="nearby-top"><button onClick={() => onNavigate('/buyer')}>‹</button><b>Warung Segar</b><button type="button" onClick={toggleOpen}>☷ {filter}</button></header>
        <div className="nearby-map"><div className="map-road road-one"/><div className="map-road road-two"/><div className="map-road road-three"/><div className="map-block block-one"/><div className="map-block block-two"/><div className="map-block block-three"/>{stores.map((store) => <button key={store.id} className={`map-marker ${store.isOpen ? 'green' : 'orange'} ${selectedId === store.id ? 'selected' : ''}`} style={positions[store.id]} onClick={() => setSelectedId(store.id)}><span>●</span>{store.name} · {distanceLabel(store.distanceMeters)}</button>)}{location && <div className="map-user-pin" title="Lokasimu">●</div>}</div>
        <section className="map-store-sheet">
          <div className="map-sheet-heading"><div><b>Warung terdekat</b><small>{stores.length} lokasi ditemukan</small></div><button type="button" onClick={useMyLocation}>Gunakan lokasi saya</button></div>
          <div className="map-store-legend"><span><i/> Buka</span><span><i/> Tutup</span></div>
          <button className="recommendation" type="button" onClick={toggleOpen}>{filter === 'Buka' ? 'Filter warung buka aktif' : 'Urut jarak terdekat'}</button>
          {selectedStore && <div className="map-selected-store"><BuyerIcon name="store" size={12}/><div><b>{selectedStore.name}</b><small>{distanceLabel(selectedStore.distanceMeters)} · {selectedStore.isOpen ? 'Buka' : 'Tutup'} · {selectedStore.hasFreshStock ? 'Produk segar tersedia' : 'Belum ada stok segar'}</small></div></div>}
          <button className="map-scan" type="button" onClick={() => onNavigate('/buyer/scan')}><BuyerIcon name="spark" size={12}/> Pindai QR Produk</button>
          <h2>Daftar Warung</h2>
          {!location && <div className="nearby-location-prompt"><p>Gunakan lokasi untuk melihat warung terdekat.</p><button type="button" onClick={useMyLocation}>Izinkan lokasi</button></div>}
          {loading && <p className="buyer-empty-state">Memuat lokasi…</p>}
          {error && <p className="buyer-page-error" role="alert">{error}</p>}
          {!loading && location && stores.length === 0 && !error && <p className="buyer-empty-state">Tidak ada warung ditemukan untuk filter ini.</p>}
          <div className="map-nearby-list">{stores.map((store) => <button key={store.id} className={selectedId === store.id ? 'selected' : ''} onClick={() => setSelectedId(store.id)}><i className={store.isOpen ? '' : 'orange'}/><span><b>{store.name}</b><small>{store.isOpen ? 'Buka' : 'Tutup'} · {store.hasFreshStock ? 'Produk segar tersedia' : 'Stok segar belum tersedia'}</small></span><em>{distanceLabel(store.distanceMeters)}</em></button>)}</div>
        </section>
      </div>
    </div>
    <BuyerBottomNav active="nearby" onNavigate={onNavigate}/>
  </main>;
}
