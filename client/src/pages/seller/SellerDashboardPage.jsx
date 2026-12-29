import { useState } from 'react';
import { SellerBottomNav, SellerHeader, SellerIcon } from '../../components/SellerUi.jsx';
import { post } from '../../api.js';
import '../../assets/css/SellerPages.css';
import '../../assets/css/SellerFeedback.css';

const products = [
  {
    id: 'milk-250', label: 'Susu 250 ml', name: 'Susu pasteurisasi', size: '250 ml', unit: 'botol',
    batches: [{ day: '27', month: 'DES', daysLeft: '2 hari lagi', code: 'BCH-2626-02' }, { day: '30', month: 'DES', daysLeft: '5 hari lagi', code: 'BCH-2626-03' }, { day: '02', month: 'JAN', daysLeft: '8 hari lagi', code: 'BCH-2626-04' }],
  },
  {
    id: 'milk-1l', label: 'Susu 1 L', name: 'Susu pasteurisasi', size: '1 L', unit: 'botol',
    batches: [{ day: '28', month: 'DES', daysLeft: '3 hari lagi', code: 'BCH-2626-05' }, { day: '03', month: 'JAN', daysLeft: '9 hari lagi', code: 'BCH-2701-01' }, { day: '10', month: 'JAN', daysLeft: '16 hari lagi', code: 'BCH-2701-02' }],
  },
  {
    id: 'yogurt-150', label: 'Yogurt 150 ml', name: 'Yogurt stroberi', size: '150 ml', unit: 'cup',
    batches: [{ day: '27', month: 'DES', daysLeft: '2 hari lagi', code: 'BCH-2626-06' }, { day: '29', month: 'DES', daysLeft: '4 hari lagi', code: 'BCH-2626-07' }, { day: '03', month: 'JAN', daysLeft: '9 hari lagi', code: 'BCH-2701-03' }],
  },
];

const initialBatchStock = { 'milk-250': [3, 10, 5], 'milk-1l': [2, 4, 3], 'yogurt-150': [1, 2, 1] };

export default function SellerDashboardPage({ onNavigate, onLogout, user }) {
  const [activeProductId, setActiveProductId] = useState(products[0].id);
  const [batchStock, setBatchStock] = useState(initialBatchStock);
  const [sales, setSales] = useState({ 'milk-250': 0, 'milk-1l': 0, 'yogurt-150': 0 });
  const [notice, setNotice] = useState('');
  const [ratings, setRatings] = useState({ packaging: 5, temperature: 5, freshness: 5 });
  const [salesSpeed, setSalesSpeed] = useState('FAST');
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackBusy, setFeedbackBusy] = useState(false);
  const activeProduct = products.find(product => product.id === activeProductId) || products[0];
  const activeBatchStock = batchStock[activeProduct.id];
  const stock = activeBatchStock.reduce((total, quantity) => total + quantity, 0);
  const priorityStock = activeBatchStock[0];
  const safeStock = stock - priorityStock;

  function sellOne() {
    if (stock === 0) {
      setNotice('Stok produk ini sudah habis.');
      return;
    }
    setBatchStock(current => {
      const updated = [...current[activeProduct.id]];
      const firstAvailableBatch = updated.findIndex(quantity => quantity > 0);
      updated[firstAvailableBatch] -= 1;
      return { ...current, [activeProduct.id]: updated };
    });
    setSales(current => ({ ...current, [activeProduct.id]: current[activeProduct.id] + 1 }));
    setNotice('Penjualan tercatat · stok FEFO diperbarui');
    window.clearTimeout(window.__sellerNotice);
    window.__sellerNotice = window.setTimeout(() => setNotice(''), 2200);
  }

  async function submitFeedback(event) {
    event.preventDefault();
    setFeedbackBusy(true);
    try {
      await post('/feedback', {
        product_name: activeProduct.label,
        batch_code: activeProduct.batches[0]?.code || null,
        packaging_rating: Number(ratings.packaging),
        temperature_rating: Number(ratings.temperature),
        freshness_rating: Number(ratings.freshness),
        sales_speed: salesSpeed,
        comment: feedbackComment.trim(),
      });
      setFeedbackComment('');
      setNotice('Penilaian terkirim ke pabrik. Terima kasih!');
      window.clearTimeout(window.__sellerNotice);
      window.__sellerNotice = window.setTimeout(() => setNotice(''), 3000);
    } catch (error) {
      setNotice(error.message || 'Penilaian belum terkirim. Coba lagi.');
    } finally {
      setFeedbackBusy(false);
    }
  }

  return <main className="seller-page">
    <SellerHeader onNavigate={onNavigate} onLogout={onLogout} user={user}/>
    <div className="seller-product-tabs" role="tablist" aria-label="Produk di toko">{products.map(product => <button key={product.id} role="tab" aria-selected={activeProduct.id === product.id} className={activeProduct.id === product.id ? 'selected' : ''} onClick={() => setActiveProductId(product.id)}>{product.label} <b>{batchStock[product.id].reduce((total, quantity) => total + quantity, 0)}</b></button>)}</div>
    <section className="seller-inventory-card"><div className="inventory-title"><span>{activeProduct.name} · Total di rak</span><span className="inventory-pill"><SellerIcon name="box" size={10}/> {activeProduct.size}</span></div><div className="inventory-number"><strong>{stock}</strong><span>{activeProduct.unit}</span></div><div className="seller-stock-stats"><div className="stock-priority"><span>Prioritas jual</span><b>{priorityStock}</b></div><div className="stock-safe"><span>Stok aman</span><b>{safeStock}</b></div></div><div className="seller-sales-note"><SellerIcon name="calendar" size={10}/> {sales[activeProduct.id] === 0 ? 'Belum ada penjualan hari ini' : `${sales[activeProduct.id]} penjualan hari ini tercatat`}</div><button className="quick-sell-button" onClick={sellOne} disabled={stock === 0}><span className="quick-sell-icon"><SellerIcon name="bag" size={13}/></span><b>Terjual 1 {activeProduct.unit}</b><span className="sell-shortcut">−1 ↵</span></button><div className="seller-utility-buttons"><button onClick={() => setNotice(`Laporan barang rusak dicatat untuk ${activeProduct.label}.`)}><SellerIcon name="warning" size={10}/> Lapor rusak</button><button onClick={() => setNotice(`Stok ${activeProduct.label} cocok dengan catatan aplikasi.`)}><SellerIcon name="check" size={10}/> Cocokkan stok</button></div></section>
    <section className="seller-batch-section"><div className="seller-section-heading"><h2>Jual dari atas lebih dulu</h2><span>✧ FEFO ({activeProduct.batches.length})</span></div><div className="seller-batch-list">{activeProduct.batches.map((batch, index) => <div key={batch.code} className={`seller-batch-row ${index === 0 ? 'priority' : ''}`}><span className="batch-date"><b>{batch.day}</b><small>{batch.month}</small></span><span className="batch-data"><b><i className={`batch-dot ${index === 0 ? 'red' : 'green'}`}/> {batch.daysLeft}</b><small>{batch.code}</small></span><strong>{activeBatchStock[index]}<small>{activeProduct.unit}</small></strong></div>)}</div><button className="show-more-batches" onClick={() => onNavigate('/seller/receive')}>⌄ &nbsp; Lihat batch lainnya</button></section>
    <section className="seller-feedback-card"><div className="seller-section-heading"><div><h2>Penilaian Produk</h2><p>Bagikan kondisi barang yang diterima agar pabrik bisa menindaklanjuti.</p></div><span>{activeProduct.label}</span></div><form onSubmit={submitFeedback}><div className="seller-feedback-ratings">{[['packaging','Kemasan'],['temperature','Suhu saat diterima'],['freshness','Kualitas barang']].map(([key,label])=><label key={key}>{label}<select value={ratings[key]} onChange={event=>setRatings(current=>({...current,[key]:event.target.value}))}>{[5,4,3,2,1].map(value=><option value={value} key={value}>{value} / 5</option>)}</select></label>)}</div><label className="seller-feedback-speed">Kecepatan laku<select value={salesSpeed} onChange={event=>setSalesSpeed(event.target.value)}><option value="FAST">Cepat laku</option><option value="NORMAL">Stabil</option><option value="SLOW">Lambat laku</option></select></label><label className="seller-feedback-comment">Catatan toko<textarea value={feedbackComment} onChange={event=>setFeedbackComment(event.target.value)} minLength={5} maxLength={1000} required placeholder="Contoh: kemasan aman, suhu tetap dingin saat diterima…"/></label><button className="seller-feedback-submit" type="submit" disabled={feedbackBusy}>{feedbackBusy?'Mengirim…':'Kirim Penilaian ke Pabrik'}</button></form></section>
    <SellerBottomNav active="/seller" onNavigate={onNavigate}/>
    {notice && <div className="seller-toast" role="status">{notice}</div>}
  </main>;
}
