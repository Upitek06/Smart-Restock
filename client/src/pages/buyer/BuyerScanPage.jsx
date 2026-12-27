import { useState } from 'react';
import { BuyerIcon } from './BuyerUi.jsx';
import BuyerBottomNav from './BuyerBottomNav.jsx';
import QrCameraScanner from '../../components/QrCameraScanner.jsx';
import '../../assets/css/BuyerApp.css';

export default function BuyerScanPage({ onNavigate }) {
  const [scanned, setScanned] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');

  function acceptCode(value) {
    setCode(value);
    setScanned(true);
    setManualOpen(false);
    setError('');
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
      if (results.length) acceptCode(results[0].rawValue);
      else setError('Kode QR tidak ditemukan di gambar ini.');
    } catch {
      setError('Gambar tidak dapat dibaca. Coba foto lain atau masukkan kode manual.');
    } finally {
      bitmap?.close();
    }
  }

  return <main className="buyer-app-page scan-page">
    <header className="scan-top"><button onClick={() => onNavigate('/buyer')} aria-label="Kembali">‹</button><b><BuyerIcon name="spark" size={12}/> Pindai QR Produk</b><span className="camera-live-indicator">● Kamera</span></header>
    <div className="camera-preview"><QrCameraScanner hint="Arahkan kode QR botol ke dalam kotak" onDetected={acceptCode}/><div className="scan-corners"><i/><i/><i/><i/></div><div className="scan-instruction">Arahkan kode QR botol ke dalam kotak</div></div>
    <div className="scan-controls"><div className="scan-actions"><label className="scan-gallery-button"><span>▧</span> Dari Galeri<input type="file" accept="image/*" onChange={event => readImage(event.target.files?.[0])}/></label><button onClick={() => setManualOpen(value => !value)}><span>▣</span> Kode Manual</button></div>{manualOpen&&<form className="manual-code-form" onSubmit={event => { event.preventDefault(); if (manualCode.trim()) acceptCode(manualCode.trim()); }}><input aria-label="Kode QR manual" placeholder="Masukkan kode QR" value={manualCode} onChange={event => setManualCode(event.target.value)} required/><button type="submit">Cek</button></form>}{error&&<p className="scan-error" role="alert">{error}</p>}{scanned&&<article className="scan-result"><b>QR terbaca</b><span>{code}</span><small>Informasi produk siap ditampilkan.</small></article>}</div>
    <BuyerBottomNav active="scan" onNavigate={onNavigate}/>
  </main>;
}
