import { useState } from 'react';
import { get, post } from '../../api.js';
import { BuyerIcon } from './BuyerUi.jsx';
import BuyerBottomNav from './BuyerBottomNav.jsx';
import QrCameraScanner from '../../components/QrCameraScanner.jsx';
import '../../assets/css/BuyerApp.css';

function tokenFrom(value) {
  const raw = value.trim();
  const match = raw.match(/\/qr\/([^/?#]+)/i);
  return match ? decodeURIComponent(match[1]) : raw;
}

export default function BuyerScanPage({ onNavigate }) {
  const [manualOpen, setManualOpen] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [code, setCode] = useState('');
  const [info, setInfo] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function acceptCode(value) {
    if (busy) return;
    const token = tokenFrom(value);
    if (!token) return;
    setCode(value); setInfo(null); setError(''); setBusy(true);
    try {
      const result = await get(`/qr/${encodeURIComponent(token)}`);
      await post('/buyer/scans', { token });
      setInfo(result);
    } catch (requestError) { setError(requestError.message || 'QR tidak dikenal.'); }
    finally { setBusy(false); }
  }

  async function readImage(file) {
    if (!file) return;
    if (!window.BarcodeDetector) { setError('Browser ini belum bisa membaca QR dari galeri. Gunakan kamera atau kode manual.'); return; }
    let bitmap;
    try {
      bitmap = await createImageBitmap(file);
      const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
      const results = await detector.detect(bitmap);
      if (results.length) await acceptCode(results[0].rawValue);
      else setError('Kode QR tidak ditemukan di gambar ini.');
    } catch (requestError) { setError(requestError.message || 'Gambar tidak dapat dibaca.'); }
    finally { bitmap?.close(); }
  }

  return <main className="buyer-app-page scan-page">
    <header className="scan-top"><button onClick={() => onNavigate('/buyer')} aria-label="Kembali">‹</button><b><BuyerIcon name="spark" size={12}/> Pindai QR Produk</b><span className="camera-live-indicator">● Kamera</span></header>
    <div className="camera-preview"><QrCameraScanner hint="Arahkan QR batch ke dalam kotak" onDetected={acceptCode}/><div className="scan-corners"><i/><i/><i/><i/></div><div className="scan-instruction">Arahkan QR batch ke dalam kotak</div></div>
    <div className="scan-controls"><div className="scan-actions"><label className="scan-gallery-button"><span>▧</span> Dari Galeri<input type="file" accept="image/*" onChange={event => readImage(event.target.files?.[0])}/></label><button onClick={() => setManualOpen(value => !value)}><span>▣</span> Kode Manual</button></div>{manualOpen&&<form className="manual-code-form" onSubmit={event => { event.preventDefault(); acceptCode(manualCode); }}><input aria-label="Token QR atau tautan" placeholder="Tempel token / tautan QR" value={manualCode} onChange={event => setManualCode(event.target.value)} required/><button type="submit" disabled={busy}>Cek</button></form>}{error&&<p className="scan-error" role="alert">{error}</p>}{busy&&<p>Memeriksa batch…</p>}{info&&<article className="scan-result"><b>{info.expired?'Batch kedaluwarsa':info.days_left<=1?'Segera dikonsumsi':'Produk masih dalam masa simpan'}</b><span>{info.product}</span><small>Batch {info.batch_code} · baik sebelum {new Date(`${info.expired_at}T12:00:00`).toLocaleDateString('id-ID')}</small><small>{info.stores.length?`Tersedia di ${info.stores.map(store=>store.name).join(', ')}`:'Belum ada toko yang mencatat stok batch ini.'}</small><button type="button" onClick={()=>{setCode('');setInfo(null);}}>Pindai produk lain</button></article>}{code&&error&&<small>Kode terbaca: {code}</small>}</div>
    <BuyerBottomNav active="scan" onNavigate={onNavigate}/>
  </main>;
}
