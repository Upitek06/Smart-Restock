import { useState } from 'react';
import { get, post } from '../../api.js';
import { BuyerIcon } from './BuyerUi.jsx';
import BuyerBottomNav from './BuyerBottomNav.jsx';
import BuyerDesktopSidebar from './BuyerDesktopSidebar.jsx';
import QrCameraScanner from '../../components/QrCameraScanner.jsx';
import '../../assets/css/BuyerApp.css';

function tokenFromQr(value) {
  const raw = value.trim();
  try {
    const url = new URL(raw);
    const match = url.pathname.match(/\/api\/qr\/([^/]+)\/?$/) || url.pathname.match(/\/qr\/([^/]+)\/?$/);
    if (match) return decodeURIComponent(match[1]);
  } catch { /* Plain QR tokens are supported too. */ }
  return raw;
}

export default function BuyerScanPage({ onNavigate, onLogout, user }) {
  const [manualOpen, setManualOpen] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [location, setLocation] = useState('KULKAS');
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMessage, setSavedMessage] = useState('');
  const [cameraKey, setCameraKey] = useState(0);

  async function acceptCode(value) {
    const token = tokenFromQr(value);
    if (!token) return;
    setChecking(true);
    setError('');
    setSavedMessage('');
    try {
      const data = await get(`/qr/${encodeURIComponent(token)}`);
      setResult({ ...data, token });
      setManualCode('');
      setManualOpen(false);
    } catch (reason) {
      setResult(null);
      setError(reason.message || 'QR tidak dapat diverifikasi.');
    } finally {
      setChecking(false);
    }
  }

  async function readImage(file) {
    if (!file) return;
    if (!window.BarcodeDetector) {
      setError('Pembacaan QR dari galeri belum didukung browser ini. Gunakan kamera atau kode manual.');
      return;
    }
    let bitmap;
    try {
      bitmap = await createImageBitmap(file);
      const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      const results = await detector.detect(bitmap);
      if (results.length) await acceptCode(results[0].rawValue);
      else setError('Kode QR tidak ditemukan di gambar ini.');
    } catch {
      setError('Gambar tidak dapat dibaca. Coba foto lain atau masukkan kode manual.');
    } finally {
      bitmap?.close();
    }
  }

  async function saveBottle() {
    if (!result) return;
    setSaving(true);
    setError('');
    try {
      await post('/buyer/fridge', { token: result.token, location });
      setSavedMessage('Botol berhasil ditambahkan ke kulkas.');
    } catch (reason) {
      setError(reason.message || 'Botol belum dapat disimpan.');
    } finally {
      setSaving(false);
    }
  }
  function scanAnother() {
    setResult(null);
    setError('');
    setSavedMessage('');
    setCameraKey((value) => value + 1);
  }

  return <main className="buyer-app-page scan-page">
    <BuyerDesktopSidebar active="scan" onNavigate={onNavigate} onLogout={onLogout} user={user}/>
    <div className="buyer-desktop-content scan-desktop-content">
      <header className="buyer-desktop-topbar"><div><h1>Pindai QR Produk</h1><p>Informasi batch diverifikasi dari server</p></div><span className="camera-live-indicator">● Kamera aktif</span></header>
      <div className="scan-desktop-grid">
        <header className="scan-top"><button onClick={() => onNavigate('/buyer')} aria-label="Kembali">‹</button><b><BuyerIcon name="spark" size={12}/> Pindai QR Produk</b><span className="camera-live-indicator">● Kamera</span></header>
        <div className="camera-preview"><QrCameraScanner key={cameraKey} hint="Arahkan kode QR botol ke dalam kotak" onDetected={acceptCode}/><div className="scan-corners"><i/><i/><i/><i/></div><div className="scan-instruction">Arahkan kode QR botol ke dalam kotak</div></div>
        <div className="scan-controls">
          <div className="scan-actions"><label className="scan-gallery-button"><span>▧</span> Dari Galeri<input type="file" accept="image/*" onChange={async (event) => { await readImage(event.target.files?.[0]); event.target.value = ''; }}/></label><button type="button" onClick={() => setManualOpen((value) => !value)}><span>▣</span> Kode Manual</button></div>
          {manualOpen && <form className="manual-code-form" onSubmit={async (event) => { event.preventDefault(); await acceptCode(manualCode); }}><input aria-label="Kode QR manual" placeholder="Tempel token atau tautan QR" value={manualCode} onChange={(event) => setManualCode(event.target.value)} required/><button type="submit" disabled={checking}>{checking ? 'Cek…' : 'Cek'}</button></form>}
          {checking && <p className="scan-status" role="status">Memeriksa QR dengan server…</p>}
          {error && <p className="scan-error" role="alert">{error}</p>}
          {error && <button className="scan-retry-button" type="button" onClick={scanAnother}>Aktifkan kamera lagi</button>}
          {result && <article className="scan-result"><b>{result.expired ? 'Batch sudah lewat tanggal' : result.days_left <= 1 ? 'Segera dikonsumsi' : 'Produk terverifikasi'}</b><span>{result.product} · Batch {result.batch_code}</span><small>Diproduksi {result.produced_at} · Baik sampai {result.expired_at}</small><small>Warung dengan stok: {result.stores.length ? result.stores.map((store) => store.name).join(', ') : 'Belum ada informasi stok tersedia'}</small><label className="scan-storage-label">Simpan sebagai<select value={location} onChange={(event) => setLocation(event.target.value)}><option value="KULKAS">Kulkas</option><option value="FREEZER">Freezer</option></select></label><button className="scan-save-bottle" type="button" onClick={saveBottle} disabled={saving || Boolean(savedMessage)}>{saving ? 'Menyimpan…' : savedMessage ? 'Sudah ditambahkan' : 'Tambahkan ke Kulkas'}</button>{savedMessage && <small role="status">{savedMessage}</small>}<button className="scan-retry-button" type="button" onClick={scanAnother}>Pindai botol lain</button></article>}
        </div>
      </div>
    </div>
    <BuyerBottomNav active="scan" onNavigate={onNavigate}/>
  </main>;
}
