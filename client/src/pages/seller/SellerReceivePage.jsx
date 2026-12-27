import { useState } from 'react';
import { SellerIcon } from '../../components/SellerUi.jsx';
import QrCameraScanner from '../../components/QrCameraScanner.jsx';
import '../../assets/css/SellerPages.css';

export default function SellerReceivePage({ onNavigate }) {
  const [quantity, setQuantity] = useState(12);
  const [saved, setSaved] = useState(false);
  const [closed, setClosed] = useState(false);
  const [qrCode, setQrCode] = useState('');
  const [manualCode, setManualCode] = useState('');
  if (closed) return <main className="seller-receive-closed"><p>Pemindaian ditutup.</p><button onClick={() => onNavigate('/seller')}>Kembali ke Beranda</button></main>;
  return <main className="seller-page seller-receive-page">
    <header className="receive-header"><div className="receive-title"><span className="receive-qr-icon"><SellerIcon name="scan" size={16}/></span><h1>Terima barang</h1></div><button className="receive-close" onClick={() => setClosed(true)}><SellerIcon name="close" size={12}/> Tutup</button></header>
    <section className="scanner-view" aria-label="Pemindai kode QR"><QrCameraScanner hint="Arahkan kamera ke QR di krat" onDetected={setQrCode}/><div className="scanner-light"/><div className="scan-frame"><i className="corner top-left"/><i className="corner top-right"/><i className="corner bottom-left"/><i className="corner bottom-right"/><span className="scan-beam"/></div><p className="scan-hint"><SellerIcon name="scan" size={10}/> Arahkan kamera ke QR di krat</p></section>
    <section className="receive-sheet"><div className="sheet-handle"/><div className="detected-row"><span className={`detected-badge ${qrCode?'is-detected':''}`}><i/> {qrCode?'QR Terdeteksi':'Menunggu kode QR'}</span><span className="detected-batch">{qrCode?qrCode.slice(0,20):'Belum ada kode'}</span></div>{qrCode?<><div className="detected-product"><span className="detected-date"><b>01</b><small>JAN</small></span><div><b>Susu pasteurisasi 250 ml</b><small>Kode {qrCode.slice(0,20)} · siap dicatat</small></div></div><div className="receive-divider"/><div className="quantity-row"><div><b>Jumlah diterima</b><small>Sesuaikan isi krat</small></div><div className="quantity-stepper"><button aria-label="Kurangi jumlah" onClick={() => setQuantity(value => Math.max(1, value - 1))}><SellerIcon name="minus" size={12}/></button><b>{quantity}</b><button aria-label="Tambah jumlah" onClick={() => setQuantity(value => value + 1)}><SellerIcon name="plus" size={12}/></button></div></div></>:<p className="receive-waiting">Hasil produk akan muncul setelah kode QR berhasil dibaca.</p>}<form className="seller-manual-code" onSubmit={event=>{event.preventDefault();if(manualCode.trim())setQrCode(manualCode.trim())}}><input aria-label="Kode batch manual" placeholder="Atau masukkan kode batch" value={manualCode} onChange={event=>setManualCode(event.target.value)}/><button type="submit">Pakai kode</button></form><button className={`save-stock-button ${saved ? 'saved' : ''}`} disabled={!qrCode} onClick={() => { setSaved(true); setTimeout(() => onNavigate('/seller'), 650); }}><span className="save-icon"><SellerIcon name={saved ? 'check' : 'box'} size={13}/></span><b>{saved ? 'Stok berhasil disimpan' : 'Simpan ke stok'}</b><span className="saved-qty">+{quantity} ✦</span></button></section>
  </main>;
}
