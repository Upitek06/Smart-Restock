import { useState } from 'react';
import { SellerIcon } from '../../components/SellerUi.jsx';
import '../../assets/css/SellerPages.css';

const qrPattern = [
  '11111110010111001111111', '10000010011001001000001', '10111010001111001011101', '10111010010001001011101', '10111010011101001011101', '10000010001011001000001', '11111110101010101111111', '00000000110100000000000', '10110111101110111001010', '01001000110001101010101', '11100111001010010111001', '00110100111100101100110', '11001110100011110101011', '00000000101110010100110', '11111110100101110011100', '10000010111010101101011', '10111010001001010011001', '10111010111110001100110', '10111010010101111010101', '10000010101110100101010', '11111110110001011110011', '00000000101101100101101', '10110111010011101001011',
];

export default function SellerReceivePage({ onNavigate }) {
  const [quantity, setQuantity] = useState(12);
  const [saved, setSaved] = useState(false);
  const [closed, setClosed] = useState(false);
  if (closed) return <main className="seller-receive-closed"><p>Pemindaian ditutup.</p><button onClick={() => onNavigate('/seller')}>Kembali ke Beranda</button></main>;
  return <main className="seller-page seller-receive-page">
    <header className="receive-header"><div className="receive-title"><span className="receive-qr-icon"><SellerIcon name="scan" size={16}/></span><h1>Terima barang</h1></div><button className="receive-close" onClick={() => setClosed(true)}><SellerIcon name="close" size={12}/> Tutup</button></header>
    <section className="scanner-view" aria-label="Pemindai kode QR"><div className="scanner-light"/><div className="scan-frame"><i className="corner top-left"/><i className="corner top-right"/><i className="corner bottom-left"/><i className="corner bottom-right"/><div className="receive-qr-code">{qrPattern.map((row, y) => [...row].map((cell, x) => cell === '1' ? <i key={`${x}-${y}`} style={{ gridColumn: x + 1, gridRow: y + 1 }}/> : null))}<span className="scan-beam"/></div></div><p className="scan-hint"><SellerIcon name="scan" size={10}/> Arahkan kamera ke QR di krat</p><span className="scanner-cam-label">KAMERA BELAKANG · AKTIF</span></section>
    <section className="receive-sheet"><div className="sheet-handle"/><div className="detected-row"><span className="detected-badge"><i/> QR Terdeteksi</span><span className="detected-batch">BCH-2026-04</span></div><div className="detected-product"><span className="detected-date"><b>01</b><small>JAN</small></span><div><b>Susu pasteurisasi 250 ml</b><small>BCH-2026-04, kedaluwarsa 7 hari lagi</small></div></div><div className="receive-divider"/><div className="quantity-row"><div><b>Jumlah diterima</b><small>Sesuaikan isi krat</small></div><div className="quantity-stepper"><button aria-label="Kurangi jumlah" onClick={() => setQuantity(value => Math.max(1, value - 1))}><SellerIcon name="minus" size={12}/></button><b>{quantity}</b><button aria-label="Tambah jumlah" onClick={() => setQuantity(value => value + 1)}><SellerIcon name="plus" size={12}/></button></div></div><button className={`save-stock-button ${saved ? 'saved' : ''}`} onClick={() => { setSaved(true); setTimeout(() => onNavigate('/seller'), 650); }}><span className="save-icon"><SellerIcon name={saved ? 'check' : 'box'} size={13}/></span><b>{saved ? 'Stok berhasil disimpan' : 'Simpan ke stok'}</b><span className="saved-qty">+{quantity} ✦</span></button></section>
  </main>;
}
