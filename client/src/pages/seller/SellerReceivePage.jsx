import { useEffect, useMemo, useState } from 'react';
import { get, post } from '../../api.js';
import { SellerIcon } from '../../components/SellerUi.jsx';
import QrCameraScanner from '../../components/QrCameraScanner.jsx';
import '../../assets/css/SellerPages.css';

function decodeScan(value) {
  const text = value.trim();
  const match = text.match(/\/qr\/([^/?#]+)/i);
  return match ? { qr_token: decodeURIComponent(match[1]) } : { batch_code: text };
}

export default function SellerReceivePage({ onNavigate, user }) {
  const [quantity, setQuantity] = useState(1);
  const [saved, setSaved] = useState(false);
  const [closed, setClosed] = useState(false);
  const [qrCode, setQrCode] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [shipments, setShipments] = useState([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const scan = useMemo(() => qrCode ? decodeScan(qrCode) : null, [qrCode]);
  const shipment = shipments.find(item => (scan?.qr_token && item.qr_token === scan.qr_token) || (scan?.batch_code && item.batch_code.toLowerCase() === scan.batch_code.toLowerCase()));

  async function refresh() {
    try {
      const { shipments: all } = await get('/shipments');
      setShipments(all.filter(item => item.status === 'SHIPPED'));
    } catch (error) { setMessage(error.message || 'Daftar kiriman gagal dimuat.'); }
  }
  useEffect(() => { refresh(); }, [user?.store_id]);

  async function receive() {
    if (!shipment || !scan) return setMessage('QR/kode batch tidak cocok dengan kiriman warung ini.');
    setBusy(true);
    try {
      const result = await post(`/shipments/${shipment.id}/receive`, { ...scan, qty: Math.min(quantity, shipment.qty) });
      setSaved(true);
      setMessage(`${result.qty} unit batch ${result.batch_code} sudah ditambahkan ke stok.`);
      setQrCode('');
      await refresh();
    } catch (error) { setMessage(error.message || 'Kiriman gagal diterima.'); }
    finally { setBusy(false); }
  }

  if (closed) return <main className="seller-receive-closed"><p>Pemindaian ditutup.</p><button onClick={() => onNavigate('/seller')}>Kembali ke Beranda</button></main>;
  return <main className="seller-page seller-receive-page">
    <header className="receive-header"><div className="receive-title"><span className="receive-qr-icon"><SellerIcon name="scan" size={16}/></span><h1>Terima barang</h1></div><button className="receive-close" onClick={() => setClosed(true)}><SellerIcon name="close" size={12}/> Tutup</button></header>
    <section className="scanner-view" aria-label="Pemindai kode QR"><QrCameraScanner hint="Arahkan kamera ke QR batch yang dikirim" onDetected={value=>{setQrCode(value);setQuantity(1);setSaved(false);setMessage('');}}/><div className="scanner-light"/><div className="scan-frame"><i className="corner top-left"/><i className="corner top-right"/><i className="corner bottom-left"/><i className="corner bottom-right"/><span className="scan-beam"/></div><p className="scan-hint"><SellerIcon name="scan" size={10}/> Arahkan kamera ke QR batch</p></section>
    <section className="receive-sheet"><div className="sheet-handle"/><div className="detected-row"><span className={`detected-badge ${shipment?'is-detected':''}`}><i/> {shipment?'Kiriman ditemukan':'Menunggu kode QR'}</span><span className="detected-batch">{shipment?.batch_code || (qrCode ? 'Kode tidak ada di daftar kiriman' : 'Belum ada kode')}</span></div>{shipment?<><div className="detected-product"><span className="detected-date"><b>{new Date(`${shipment.expired_at}T12:00:00`).getDate()}</b><small>{new Date(`${shipment.expired_at}T12:00:00`).toLocaleDateString('id-ID',{month:'short'}).toUpperCase()}</small></span><div><b>{shipment.product}</b><small>{shipment.qty} unit · baik sebelum {new Date(`${shipment.expired_at}T12:00:00`).toLocaleDateString('id-ID')}</small></div></div><div className="receive-divider"/><div className="quantity-row"><div><b>Jumlah diterima</b><small>Maksimal {shipment.qty} unit</small></div><div className="quantity-stepper"><button aria-label="Kurangi jumlah" onClick={() => setQuantity(value => Math.max(1, value - 1))}><SellerIcon name="minus" size={12}/></button><b>{quantity}</b><button aria-label="Tambah jumlah" onClick={() => setQuantity(value => Math.min(shipment.qty, value + 1))}><SellerIcon name="plus" size={12}/></button></div></div></>:<p className="receive-waiting">{shipments.length ? `${shipments.length} kiriman menunggu diterima.` : 'Belum ada kiriman menunggu.'}</p>}<form className="seller-manual-code" onSubmit={event=>{event.preventDefault();if(manualCode.trim()){setQrCode(manualCode.trim());setQuantity(1);setSaved(false);setMessage('');}}}><input aria-label="Kode batch manual" placeholder="Atau masukkan kode batch" value={manualCode} onChange={event=>setManualCode(event.target.value)}/><button type="submit">Pakai kode</button></form><button className={`save-stock-button ${saved ? 'saved' : ''}`} disabled={!shipment || busy} onClick={receive}><span className="save-icon"><SellerIcon name={saved ? 'check' : 'box'} size={13}/></span><b>{busy?'Menyimpan…':saved?'Stok berhasil disimpan':'Simpan ke stok'}</b><span className="saved-qty">+{quantity}</span></button>{message&&<p role="status">{message}</p>}</section>
  </main>;
}
