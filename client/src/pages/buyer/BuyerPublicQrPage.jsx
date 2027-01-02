import { useEffect, useState, useRef } from 'react';
import QRCode from 'qrcode';
import { BuyerQrIcon } from '../../components/BuyerUi.jsx';
import '../../assets/css/BuyerPublicQrPage.css';

export default function BuyerPublicQrPage({ onNavigate }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const token = window.location.pathname.split('/qr/')[1];
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!token) {
      setError('Token QR tidak ditemukan');
      setLoading(false);
      return;
    }
    fetch('/api/qr/' + token)
      .then(res => {
        if (!res.ok) throw res;
        return res.json();
      })
      .then(json => {
        setData(json);
        setLoading(false);
      })
      .catch(async err => {
        let msg = 'Gagal memuat data QR';
        if (err?.status === 404) msg = 'QR tidak dikenal';
        else if (err?.json) { const j = await err.json(); msg = j.error?.message || msg; }
        setError(msg);
        setLoading(false);
      });
  }, [token]);

  // Generate QR code on canvas when data loads
  useEffect(() => {
    if (!data || !canvasRef.current) return;
    
    const pageUrl = window.location.href;
    QRCode.toCanvas(canvasRef.current, pageUrl, {
      width: 200,
      margin: 2,
      color: {
        dark: '#1a2e1f',
        light: '#ffffff'
      },
      errorCorrectionLevel: 'M'
    }).catch(err => {
      console.error('QR code generation failed:', err);
    });
  }, [data]);

  if (loading) {
    return <main className='buyer-public-qr-page loading'><div className='qr-skeleton'/></main>;
  }
  if (error) {
    return (
      <main className='buyer-public-qr-page error'>
        <div className='error-card'>
          <BuyerQrIcon name='alert' size={48} />
          <h1>Tidak Ditemukan</h1>
          <p>{error}</p>
          <button onClick={() => onNavigate('/buyer/nearby')}>Cari Toko Lain</button>
        </div>
      </main>
    );
  }

  const { batch_code, product, produced_at, expired_at, days_left, expired, stores } = data;

  return (
    <main className='buyer-public-qr-page'>
      <article className='qr-card'>
        <header className='qr-header'>
          <BuyerQrIcon name='batch' size={24} />
          <div>
            <h1>{product}</h1>
            <small>Batch: {batch_code}</small>
          </div>
          {expired && <span className='expired-badge'>KADALUWARSA</span>}
        </header>

        <section className='qr-dates'>
          <div className='date-item'>
            <span className='date-label'>Produksi</span>
            <span className='date-value'>{produced_at}</span>
          </div>
          <div className='date-item'>
            <span className='date-label'>Kedaluwarsa</span>
            <span className='date-value'>{expired_at}</span>
          </div>
          <div className='date-item days-left' data-expired={expired}>
            <span className='date-label'>Sisa hari</span>
            <span className='date-value'>{days_left} hari</span>
          </div>
        </section>

        <section className='qr-stores' aria-label='Toko yang menjual'>
          <h2>Tersedia di</h2>
          <ul>
            {stores.map((store, i) => (
              <li key={i}><BuyerQrIcon name='store' size={14} /> {store.name}</li>
            ))}
          </ul>
        </section>

        <section className='qr-code-section' aria-label='Kode QR untuk verifikasi'>
          <canvas ref={canvasRef} className='qr-canvas' width='200' height='200'></canvas>
          <p className='qr-caption'>Scan untuk verifikasi</p>
        </section>

        <footer className='qr-footer'>
          <small>Halaman publik · Stok tidak ditampilkan</small>
        </footer>
      </article>
    </main>
  );
}