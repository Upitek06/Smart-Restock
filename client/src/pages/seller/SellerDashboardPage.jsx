import { useEffect, useMemo, useState } from 'react';
import { get, post } from '../../api.js';
import { SellerBottomNav, SellerHeader, SellerIcon } from '../../components/SellerUi.jsx';
import '../../assets/css/SellerPages.css';

export default function SellerDashboardPage({ onNavigate, onLogout, user }) {
  const [products, setProducts] = useState([]);
  const [stockRows, setStockRows] = useState([]);
  const [summary, setSummary] = useState({ sold_today: 0, damaged_today: 0 });
  const [transfers, setTransfers] = useState([]);
  const [activeProductId, setActiveProductId] = useState(null);
  const [notice, setNotice] = useState('');
  const [contextText, setContextText] = useState('');
  const [contextDraft, setContextDraft] = useState(null);
  const [contextMessage, setContextMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const activeProduct = products.find(product => product.id === activeProductId) || products[0];
  const productBatches = useMemo(() => stockRows.filter(row => row.product_id === activeProduct?.id), [stockRows, activeProduct?.id]);
  const stock = productBatches.reduce((total, batch) => total + batch.free, 0);
  const priorityStock = productBatches[0]?.free || 0;
  const safeStock = Math.max(0, stock - priorityStock);

  async function refresh() {
    if (!user?.store_id) return;
    try {
      const [productData, stockData, summaryData, transferData] = await Promise.all([
        get('/products'), get(`/stores/${user.store_id}/stock`), get(`/stores/${user.store_id}/summary`), get('/redistributions'),
      ]);
      setProducts(productData.products.map(product => ({ ...product, label: product.name, size: '', unit: 'unit' })));
      setStockRows(stockData.batches);
      setSummary(summaryData);
      setTransfers(transferData.redistributions);
      setActiveProductId(current => current || productData.products[0]?.id || null);
    } catch (error) { setNotice(error.message || 'Stok gagal dimuat.'); }
  }
  useEffect(() => { refresh(); }, [user?.store_id]);

  async function recordEvent(body, success) {
    setBusy(true);
    try {
      await post('/events', { ...body, event_id: crypto.randomUUID() });
      setNotice(success);
      await refresh();
    } catch (error) { setNotice(error.message || 'Perubahan stok gagal disimpan.'); }
    finally {
      setBusy(false);
      window.clearTimeout(window.__sellerNotice);
      window.__sellerNotice = window.setTimeout(() => setNotice(''), 2600);
    }
  }

  function sellOne() {
    if (stock < 1) return setNotice('Stok produk ini sudah habis.');
    recordEvent({ type: 'TERJUAL', qty: 1 }, 'Penjualan tercatat · stok FEFO diperbarui');
  }

  function reportDamage() {
    const batch = productBatches.find(item => item.free > 0);
    if (batch) recordEvent({ type: 'RUSAK', batch_id: batch.batch_id, qty: 1 }, '1 unit rusak dicatat.');
  }

  function reconcile() {
    const batch = productBatches[0];
    if (!batch) return;
    const input = window.prompt(`Jumlah fisik untuk ${batch.batch_code}:`, String(batch.qty));
    if (input === null) return;
    const actual_qty = Number(input);
    if (!Number.isInteger(actual_qty) || actual_qty < 0) return setNotice('Jumlah stok harus angka bulat nol atau lebih.');
    recordEvent({ type: 'REKONSILIASI', batch_id: batch.batch_id, actual_qty }, 'Rekonsiliasi stok disimpan.');
  }

  async function transferAction(transfer) {
    try {
      if (transfer.status === 'APPROVED' && transfer.from.id === user?.store_id) {
        await post(`/redistributions/${transfer.id}/ship`, {});
        setNotice('Transfer dikirim. Toko tujuan dapat memindai kode batch.');
      } else if (transfer.status === 'SHIPPED' && transfer.to.id === user?.store_id) {
        await post(`/redistributions/${transfer.id}/receive`, { batch_code: transfer.batch_code });
        setNotice('Transfer diterima dan stok diperbarui.');
      }
      await refresh();
    } catch (error) { setNotice(error.message || 'Transfer gagal diperbarui.'); }
  }

  async function submitContext(event) {
    event.preventDefault();
    setBusy(true); setContextMessage('');
    try {
      const result = await post('/chat', { message: contextText });
      if (result.draft) { setContextDraft(result); setContextMessage('Draf catatan siap. Konfirmasi agar status toko diperbarui.'); }
      else setContextMessage(result.question || 'Asisten memerlukan keterangan tambahan.');
    } catch (error) { setContextMessage(error.message || 'Catatan gagal diproses.'); }
    finally { setBusy(false); }
  }

  async function confirmContext() {
    if (!contextDraft?.id) return;
    setBusy(true);
    try {
      await post(`/chat/${contextDraft.id}/confirm`, {});
      setContextDraft(null); setContextText(''); setContextMessage('Catatan toko dikonfirmasi dan status diperbarui.');
    } catch (error) { setContextMessage(error.message || 'Catatan gagal dikonfirmasi.'); }
    finally { setBusy(false); }
  }

  return <main className="seller-page">
    <SellerHeader onNavigate={onNavigate} user={user}/>
    <div className="seller-product-tabs" role="tablist" aria-label="Produk di toko">{products.map(product => <button key={product.id} role="tab" aria-selected={activeProduct?.id === product.id} className={activeProduct?.id === product.id ? 'selected' : ''} onClick={() => setActiveProductId(product.id)}>{product.name}<b>{stockRows.filter(batch => batch.product_id === product.id).reduce((total, batch) => total + batch.free, 0)}</b></button>)}</div>
    {!activeProduct && <p role="status">{notice || 'Belum ada produk atau stok yang terdaftar.'}</p>}
    {activeProduct && <>
      <section className="seller-inventory-card"><div className="inventory-title"><span>{activeProduct.name} · Total di rak</span><span className="inventory-pill"><SellerIcon name="box" size={10}/> Stok saat ini</span></div><div className="inventory-number"><strong>{stock}</strong><span>unit</span></div><div className="seller-stock-stats"><div className="stock-priority"><span>Prioritas jual</span><b>{priorityStock}</b></div><div className="stock-safe"><span>Stok aman</span><b>{safeStock}</b></div></div><div className="seller-sales-note"><SellerIcon name="calendar" size={10}/> {summary.sold_today} unit terjual hari ini</div><button className="quick-sell-button" disabled={busy || stock === 0} onClick={sellOne}><span className="quick-sell-icon"><SellerIcon name="bag" size={13}/></span><b>Terjual 1 unit</b><span className="sell-shortcut">−1 ↵</span></button><div className="seller-utility-buttons"><button disabled={busy || !productBatches.length} onClick={reportDamage}><SellerIcon name="warning" size={10}/> Lapor rusak</button><button disabled={busy || !productBatches.length} onClick={reconcile}><SellerIcon name="check" size={10}/> Cocokkan stok</button></div></section>
      <section className="seller-batch-section"><div className="seller-section-heading"><h2>Jual dari batch terdekat kedaluwarsa</h2><span>✧ FEFO ({productBatches.length})</span></div><div className="seller-batch-list">{productBatches.map((batch, index) => { const date = new Date(`${batch.expired_at}T12:00:00`); return <div key={batch.batch_id} className={`seller-batch-row ${index === 0 ? 'priority' : ''}`}><span className="batch-date"><b>{date.getDate()}</b><small>{date.toLocaleDateString('id-ID', { month: 'short' }).toUpperCase()}</small></span><span className="batch-data"><b><i className={`batch-dot ${index === 0 ? 'red' : 'green'}`}/> {batch.days_left < 0 ? 'Kedaluwarsa' : `${batch.days_left} hari lagi`}</b><small>{batch.batch_code}</small></span><strong>{batch.free}<small>unit</small></strong></div>; })}{!productBatches.length && <p>Belum ada stok produk ini.</p>}</div><button className="show-more-batches" onClick={() => onNavigate('/seller/receive')}>⌄ &nbsp; Terima kiriman</button></section>
    </>}
    <section className="seller-batch-section"><div className="seller-section-heading"><h2>Transfer antar warung</h2><span>{transfers.length} transfer</span></div><div className="seller-batch-list">{transfers.map(item=><div key={item.id} className="seller-batch-row"><span className="batch-data"><b>{item.from.name} → {item.to.name}</b><small>{item.batch_code} · {item.qty} unit · {item.status}</small></span>{((item.status==='APPROVED'&&item.from.id===user?.store_id)||(item.status==='SHIPPED'&&item.to.id===user?.store_id))&&<button onClick={()=>transferAction(item)}>{item.status==='APPROVED'?'Kirim':'Terima'}</button>}</div>)}{!transfers.length&&<p>Belum ada transfer.</p>}</div></section>
    <section className="seller-batch-section"><div className="seller-section-heading"><h2>Catatan kondisi toko</h2><span>Asisten JalurStok</span></div><form onSubmit={submitContext}><input value={contextText} onChange={event=>setContextText(event.target.value)} placeholder="Contoh: toko tutup sampai besok" required maxLength="500"/><button disabled={busy}>{busy?'Memproses…':'Buat draf'}</button></form>{contextMessage&&<p role="status">{contextMessage}</p>}{contextDraft&&<div><p>{contextDraft.draft.note||contextDraft.draft.status_tag} · sampai {contextDraft.draft.valid_until}</p><button disabled={busy} onClick={confirmContext}>Konfirmasi catatan</button></div>}</section>
    <SellerBottomNav active="/seller" onNavigate={onNavigate}/>
    {notice && <div className="seller-toast" role="status">{notice}</div>}
  </main>;
}
