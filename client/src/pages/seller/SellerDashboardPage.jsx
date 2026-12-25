import { useState } from 'react';
import { SellerBottomNav, SellerHeader, SellerIcon } from '../../components/SellerUi.jsx';
import '../../assets/css/SellerPages.css';

export default function SellerDashboardPage({ onNavigate, onLogout }) {
  const [stock, setStock] = useState(18);
  const [sold, setSold] = useState(1);
  const [notice, setNotice] = useState('');
  function sellOne() {
    setStock(value => Math.max(0, value - 1));
    setSold(value => value + 1);
    setNotice('Penjualan tercatat · stok FEFO diperbarui');
    window.clearTimeout(window.__sellerNotice);
    window.__sellerNotice = window.setTimeout(() => setNotice(''), 2200);
  }

  return <main className="seller-page">
    <SellerHeader onLogout={onLogout}/>
    <div className="seller-product-tabs"><button className="selected">Susu 250 ml <b>{stock}</b></button><button>Susu 1 L <b>9</b></button><button>Yogurt 150 ml <b>4</b></button></div>
    <section className="seller-inventory-card"><div className="inventory-title"><span>Susu pasteurisasi · Total di rak</span><span className="inventory-pill"><SellerIcon name="box" size={10}/> 250 ml</span></div><div className="inventory-number"><strong>{stock}</strong><span>botol</span></div><div className="seller-stock-stats"><div className="stock-priority"><span>Prioritas jual</span><b>3</b></div><div className="stock-safe"><span>Stok aman</span><b>15</b></div></div><div className="seller-sales-note"><SellerIcon name="calendar" size={10}/> {sold === 1 ? 'Belum ada penjualan hari ini' : `${sold - 1} penjualan hari ini tercatat`}</div><button className="quick-sell-button" onClick={sellOne}><span className="quick-sell-icon"><SellerIcon name="bag" size={13}/></span><b>Terjual 1 botol</b><span className="sell-shortcut">−1 ↵</span></button><div className="seller-utility-buttons"><button onClick={() => setNotice('Laporan barang rusak dicatat untuk ditinjau pabrik.')}><SellerIcon name="warning" size={10}/> Lapor rusak</button><button onClick={() => setNotice('Stok fisik cocok dengan catatan aplikasi.')}><SellerIcon name="check" size={10}/> Cocokkan stok</button></div></section>
    <section className="seller-batch-section"><div className="seller-section-heading"><h2>Jual dari atas lebih dulu</h2><span>✧ FEFO (4)</span></div><div className="seller-batch-list"><div className="seller-batch-row priority"><span className="batch-date"><b>27</b><small>DES</small></span><span className="batch-data"><b><i className="batch-dot red"/> 2 hari lagi</b><small>BCH-2626-02</small></span><strong>3<small>botol</small></strong></div><div className="seller-batch-row"><span className="batch-date"><b>30</b><small>DES</small></span><span className="batch-data"><b><i className="batch-dot green"/> 5 hari lagi</b><small>BCH-2626-03</small></span><strong>10<small>botol</small></strong></div><div className="seller-batch-row"><span className="batch-date"><b>02</b><small>JAN</small></span><span className="batch-data"><b><i className="batch-dot green"/> 8 hari lagi</b><small>BCH-2626-04</small></span><strong>5<small>botol</small></strong></div></div><button className="show-more-batches" onClick={() => onNavigate('/seller/receive')}>⌄ &nbsp; Lihat 1 batch lainnya (5 JAN)</button></section>
    <SellerBottomNav active="/seller" onNavigate={onNavigate}/>
    {notice && <div className="seller-toast" role="status">{notice}</div>}
  </main>;
}
