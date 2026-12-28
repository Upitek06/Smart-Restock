import { useEffect, useMemo, useState } from 'react';
import { get, post } from '../../api.js';
import { SellerBottomNav, SellerHeader, SellerIcon } from '../../components/SellerUi.jsx';
import '../../assets/css/SellerPages.css';

const statusLabel = { REQUESTED: 'Menunggu persetujuan', APPROVED: 'Disetujui', REJECTED: 'Ditolak', SHIPPED: 'Dikirim', RECEIVED: 'Diterima' };

export default function SellerOrderPage({ onNavigate, user }) {
  const [products, setProducts] = useState([]);
  const [stock, setStock] = useState([]);
  const [orders, setOrders] = useState([]);
  const [quantities, setQuantities] = useState({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const totalCrates = useMemo(() => Object.values(quantities).reduce((sum, quantity) => sum + quantity, 0), [quantities]);

  async function refresh() {
    if (!user?.store_id) return;
    try {
      const [productData, stockData, orderData] = await Promise.all([
        get('/products'), get(`/stores/${user.store_id}/stock`), get('/restock-orders'),
      ]);
      setProducts(productData.products);
      setStock(stockData.batches);
      setOrders(orderData.orders);
      setQuantities(current => Object.keys(current).length ? current : Object.fromEntries(productData.products.map(item => [item.id, 0])));
    } catch (error) { setMessage(error.message || 'Data pesanan gagal dimuat.'); }
  }
  useEffect(() => { refresh(); }, [user?.store_id]);

  function changeQuantity(id, delta) {
    setQuantities(current => ({ ...current, [id]: Math.max(0, (current[id] || 0) + delta) }));
  }

  async function sendOrder() {
    const items = Object.entries(quantities).filter(([, quantity]) => quantity > 0).map(([product_id, quantity]) => ({ product_id: Number(product_id), quantity }));
    if (!items.length) return;
    setBusy(true);
    try {
      const order = await post('/restock-orders', { items });
      setMessage(`Pesanan #${order.id} dikirim ke pabrik untuk disetujui.`);
      setQuantities(current => Object.fromEntries(Object.keys(current).map(id => [id, 0])));
      await refresh();
    } catch (error) { setMessage(error.message || 'Pesanan gagal dikirim.'); }
    finally { setBusy(false); }
  }

  return <main className="seller-page seller-order-page">
    <SellerHeader onNavigate={onNavigate} user={user}/>
    <section className="supplier-order-card"><div className="supplier-card-head"><div><span>Pesanan ke pabrik</span><small className="restock-badge"><i/> {products.length} produk tersedia</small></div><strong>{totalCrates}</strong><span className="crate-unit">unit diminta</span></div><div className="delivery-estimate"><SellerIcon name="truck" size={11}/><span>Pesanan perlu disetujui pabrik sebelum dikirim</span><small>JALURSTOK</small></div><button className={`send-order-button ${message.startsWith('Pesanan #') ? 'sent' : ''}`} disabled={totalCrates === 0 || busy} onClick={sendOrder}><span className="send-play"><SellerIcon name={message.startsWith('Pesanan #') ? 'check' : 'play'} size={11}/></span><b>{busy ? 'Mengirim…' : 'Kirim permintaan restok'}</b><span className="send-total">{totalCrates} unit <SellerIcon name="arrow" size={11}/></span></button>{message&&<p role="status">{message}</p>}</section>
    <section className="order-items-section"><div className="order-section-title"><h2>Pilih jumlah</h2><span>Stok tersimpan di server</span></div><div className="seller-order-items">{products.map(item => { const quantity = quantities[item.id] || 0; const available = stock.filter(batch => batch.product_id === item.id).reduce((sum, batch) => sum + batch.free, 0); const recommended = available < 10; return <article key={item.id} className={`seller-order-item ${recommended ? 'recommended' : ''}`}><div className="order-item-copy"><span className={`order-stock-state ${recommended ? 'low' : 'safe'}`}><i/>{recommended ? 'Perlu restok' : 'Stok cukup'}</span><b>{item.name}</b><small>Sisa di rak: {available} unit</small></div><div className="order-stepper"><button aria-label={`Kurangi ${item.name}`} onClick={() => changeQuantity(item.id, -1)}><SellerIcon name="minus" size={12}/></button><b>{quantity}</b><button aria-label={`Tambah ${item.name}`} onClick={() => changeQuantity(item.id, 1)}><SellerIcon name="plus" size={12}/></button></div></article>; })}{!products.length&&<p>Belum ada produk terdaftar.</p>}</div></section>
    <section className="order-items-section"><div className="order-section-title"><h2>Riwayat permintaan</h2><span>{orders.length} pesanan</span></div><div className="seller-order-items">{orders.map(order=><article key={order.id} className="seller-order-item"><div className="order-item-copy"><b>Pesanan #{order.id}</b><small>{new Date(order.created_at).toLocaleString('id-ID')}</small></div><span>{order.total_crates} unit · {statusLabel[order.status] || order.status}</span></article>)}{!orders.length&&<p>Belum ada permintaan restok.</p>}</div></section>
    <SellerBottomNav active="/seller/order" onNavigate={onNavigate}/>
  </main>;
}
