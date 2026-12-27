import { useMemo, useState } from 'react';
import { SellerBottomNav, SellerHeader, SellerIcon } from '../../components/SellerUi.jsx';
import '../../assets/css/SellerPages.css';

const products = [
  { id: 'susu', name: 'Susu pasteurisasi 250 ml', stock: 18, recommended: 1, unit: 'krat = 12 botol' },
  { id: 'gula', name: 'Gula segar murni 1 L', stock: 9, recommended: 0, unit: 'krat = 12 botol' },
  { id: 'yogurt', name: 'Yogurt stroberi 150 ml', stock: 14, recommended: 0, unit: 'krat = 12 cup' },
];

export default function SellerOrderPage({ onNavigate, onLogout }) {
  const [quantities, setQuantities] = useState({ susu: 1, gula: 0, yogurt: 0 });
  const [sent, setSent] = useState(false);
  const totalCrates = useMemo(() => Object.values(quantities).reduce((sum, quantity) => sum + quantity, 0), [quantities]);
  function changeQuantity(id, delta) {
    setSent(false);
    setQuantities(current => ({ ...current, [id]: Math.max(0, current[id] + delta) }));
  }

  return <main className="seller-page seller-order-page">
    <SellerHeader onNavigate={onNavigate}/>
    <section className="supplier-order-card"><div className="supplier-card-head"><div><span>Pesanan ke supplier</span><small className="restock-badge"><i/> 1 perlu restock</small></div><strong>{totalCrates}</strong><span className="crate-unit">krat dipilih</span></div><div className="delivery-estimate"><SellerIcon name="truck" size={11}/><span>Estimasi tiba Besok, 07:00 WIB</span><small>SUP-01</small></div><button className={`send-order-button ${sent ? 'sent' : ''}`} disabled={totalCrates === 0} onClick={() => setSent(true)}><span className="send-play"><SellerIcon name={sent ? 'check' : 'play'} size={11}/></span><b>{sent ? 'Pesanan terkirim' : 'Kirim pesanan stok'}</b><span className="send-total">{totalCrates} krat <SellerIcon name="arrow" size={11}/></span></button></section>
    <section className="order-items-section"><div className="order-section-title"><h2>Pilih jumlah krat</h2><span>1 krat = 12 botol</span></div><div className="seller-order-items">{products.map(item => { const quantity = quantities[item.id]; const restock = item.recommended > 0; return <article key={item.id} className={`seller-order-item ${restock ? 'recommended' : ''}`}><div className="order-item-copy"><span className={`order-stock-state ${restock ? 'low' : 'safe'}`}><i/>{restock ? 'Saran: +1 krat' : 'Stok cukup'}</span><b>{item.name}</b><small>Sisa di rak: {item.stock} {item.id === 'yogurt' ? 'cup' : 'botol'}</small></div><div className="order-stepper"><button aria-label={`Kurangi ${item.name}`} onClick={() => changeQuantity(item.id, -1)}><SellerIcon name="minus" size={12}/></button><b>{quantity}</b><button aria-label={`Tambah ${item.name}`} onClick={() => changeQuantity(item.id, 1)}><SellerIcon name="plus" size={12}/></button></div></article>; })}</div></section>
    <SellerBottomNav active="/seller/order" onNavigate={onNavigate}/>
    {sent && <div className="seller-toast order-toast" role="status">Pesanan stok {totalCrates} krat terkirim ke supplier.</div>}
  </main>;
}
