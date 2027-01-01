import { useEffect, useMemo, useRef, useState } from 'react';
import '../../assets/css/SellerDashboard.css';

const iconPaths = {
  shop: <><path fill="currentColor" stroke="none" d="M4.5 3.6h15v2.1h-15z"/><path fill="currentColor" stroke="none" d="M4.5 6.9h2.9v2.2H4.5zM8.6 6.9h2.9v2.2H8.6zM12.7 6.9h2.9v2.2h-2.9zM16.8 6.9h2.7v2.2h-2.7z"/><path fill="currentColor" stroke="none" d="M6.3 9.7h11.4v8.2c0 .5-.4.9-.9.9H7.2c-.5 0-.9-.4-.9-.9V9.7Z"/></>,
  register: <><rect x="5" y="4" width="14" height="5" rx="1.2"/><path d="M6 9h12v11H6zM9 13h6M9 16h3"/></>,
  scan: <><path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><path d="M8.4 8v8M12 7.6v8.8M15.6 8v8"/></>,
  archive: <><rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9M10 13h4"/></>,
  profile: <><circle cx="12" cy="8" r="3.2"/><path d="M5.5 20a6.5 6.5 0 0 1 13 0"/></>,
  search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
  trending: <><path d="m3.5 17 5.8-5.8 4 4L20 8.5"/><path d="M14.8 8.5H20V13.7"/></>,
  clipboard: <><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4.6h6v2.4H9z" fill="currentColor" stroke="none"/><path d="m8.6 13.1 2.2 2.2 4.6-4.6"/></>,
  alertFill: <><circle cx="12" cy="12" r="9" fill="currentColor" stroke="none"/><path d="M12 7.4v5.2" stroke="#fff" strokeWidth="2"/><circle cx="12" cy="16.1" r="1" fill="#fff" stroke="none"/></>,
  clock: <><circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2"/></>,
  clockSolid: <><circle cx="12" cy="12" r="9" fill="currentColor" stroke="none"/><path d="M12 7.2V12l3.2 1.9" stroke="#fff5ef" strokeWidth="2.2"/></>,
  warning: <><path d="m12 3 10 18H2L12 3Z"/><path d="M12 9v5m0 3h.01"/></>,
  bag: <><rect x="5" y="9" width="14" height="13" rx="1.8"/><path d="M9.7 11.2V8.8a2.3 2.3 0 0 1 4.6 0v2.4"/></>,
  qr: <path fill="currentColor" fillRule="evenodd" stroke="none" strokeLinejoin="miter" d="M3 3h8v8H3V3Zm2 2v4h4V5H5ZM13 3h8v8h-8V3Zm2 2v4h4V5h-4ZM3 13h8v8H3v-8Zm2 2v4h4v-4H5ZM13 13h3v2h-3v-2ZM18 13h3v3h-3v-3ZM13 17h2v3h-2v-3ZM18 18h3v3h-3v-3Z"/>,
  chevronDown: <path d="m6 9 6 6 6-6"/>,
  checkSquare: <><rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M8.6 9h5.2"/><path d="m8.6 14 2.1 2.1 4.7-4.7"/></>,
  close: <><path d="m6 6 12 12M18 6 6 18"/></>,
  download: <><path d="M12 3v12m-5-5 5 5 5-5"/><path d="M4 20h16"/></>,
  carton: <><rect x="4.5" y="2.2" width="15" height="19.6" rx="3"/><path d="M5 7.8h14"/><path d="M12 10.8c-2.2 2.4-3.3 3.9-3.3 5.3a3.3 3.3 0 0 0 6.6 0c0-1.4-1.1-2.9-3.3-5.3Z"/></>,
  bottle: <><path d="M9.7 2h4.6v2.4h1.5l2 3.2v10.1a2.9 2.9 0 0 1-2.9 2.9H8.9A2.9 2.9 0 0 1 6 17.7V7.6l2-3.2h1.7V2Z"/><path d="M9.7 7.7h4.6"/></>,
  cone: <><path d="M12 1.8c-1.7.9-3.3 2.3-4 4-.5 1.4.3 2.7 1.6 3.4 1.5.9 3.3.9 4.8 0 1.3-.7 2.1-2 1.6-3.4-.7-1.7-2.3-3.1-4-4Z"/><path d="M8.2 9.7c2.5 1 5.1 1 7.6 0"/><path d="M12 11.2c-.8 3.6-2.3 6.8-4.3 9.7-.3.5 0 1.1.6 1.1h7.4c.6 0 .9-.6.6-1.1-2-2.9-3.5-6.1-4.3-9.7Z"/></>,
  cheese: <path fill="currentColor" fillRule="evenodd" clipRule="evenodd" stroke="none" d="M3.8 8.2C3.8 4.7 6.7 2 10.3 2h3.4c3.6 0 6.5 2.7 6.5 6.2v7.4c0 2.1-1.7 3.8-3.8 3.8H7.6c-2.1 0-3.8-1.7-3.8-3.8V8.2Zm3.7 2a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm4.5-.9a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Zm4.3 2.1a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3ZM8.6 16.4a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Zm5.6.3a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 0 0 0-2.6Z"/>,
};

function Icon({ name, size = 14, strokeWidth = 1.7 }) {
  return <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">{iconPaths[name]}</svg>;
}

const INITIAL_PRODUCTS = [
  {
    id: 'susu-250',
    name: 'Susu 250 ml',
    price: 8500,
    unit: 'botol',
    priceUnit: 'botol',
    icon: 'carton',
    tone: 'green',
    batches: [
      { code: 'BCH-2026-01', expires: '29 Des 2026', due: 'Besok', daysLeft: 1, stock: 3 },
      { code: 'BCH-2026-04', expires: '01 Jan 2027', due: '4 hari', daysLeft: 4, stock: 5 },
      { code: 'BCH-2026-07', expires: '04 Jan 2027', due: '7 hari', daysLeft: 7, stock: 6 },
      { code: 'BCH-2026-09', expires: '08 Jan 2027', due: '11 hari', daysLeft: 11, stock: 4 },
    ],
  },
  {
    id: 'susu-1l',
    name: 'Susu 1L',
    price: 26000,
    unit: 'karton',
    priceUnit: 'karton',
    icon: 'bottle',
    tone: 'green',
    batches: [
      { code: 'BCH-2026-02', expires: '30 Des 2026', due: '2 hari', daysLeft: 2, stock: 2 },
      { code: 'BCH-2026-05', expires: '03 Jan 2027', due: '6 hari', daysLeft: 6, stock: 4 },
      { code: 'BCH-2026-08', expires: '10 Jan 2027', due: '13 hari', daysLeft: 13, stock: 3 },
    ],
  },
  {
    id: 'yogurt-150',
    name: 'Yogurt 150 ml',
    price: 7000,
    unit: 'cup',
    priceUnit: 'cup',
    icon: 'cone',
    tone: 'orange',
    batches: [
      { code: 'YGR-2026-02', expires: '29 Des 2026', due: 'Besok', daysLeft: 1, stock: 1 },
      { code: 'YGR-2026-05', expires: '02 Jan 2027', due: '5 hari', daysLeft: 5, stock: 5 },
      { code: 'YGR-2026-08', expires: '09 Jan 2027', due: '12 hari', daysLeft: 12, stock: 8 },
    ],
  },
  {
    id: 'keju-200',
    name: 'Keju 200 g',
    price: 22000,
    unit: 'pak',
    priceUnit: 'pak',
    icon: 'cheese',
    tone: 'slate',
    batches: [
      { code: 'KEJ-2026-01', expires: '05 Jan 2027', due: '8 hari', daysLeft: 8, stock: 2 },
      { code: 'KEJ-2026-04', expires: '12 Jan 2027', due: '15 hari', daysLeft: 15, stock: 4 },
    ],
  },
];

const INITIAL_SOLD = {
  'susu-250': 8,
  'susu-1l': 1,
  'yogurt-150': 3,
  'keju-200': 2,
};

const INITIAL_ACTIVITIES = [
  { id: 'activity-1', title: 'Terjual 2× Susu 250 ml', sub: 'Batch BCH-2026-01', time: '15:24' },
  { id: 'activity-2', title: 'Terima 12× Susu 250 ml', sub: 'Scan QR · BCH-2026-09', time: '14:10', tone: 'green' },
  { id: 'activity-3', title: 'Terjual 1× Yogurt 150 ml', sub: 'Batch YGR-2026-02', time: '11:35' },
];

const SHIFT_DATE = 'Senin, 28 Desember 2026';
const DAMAGE_REASONS = ['Kemasan rusak', 'Bocor', 'Kedaluwarsa', 'Lainnya'];

function formatRupiah(value) {
  return `Rp ${new Intl.NumberFormat('id-ID').format(value)}`;
}

function stockOf(product) {
  return product.batches.reduce((total, batch) => total + batch.stock, 0);
}

function priorityStockOf(product) {
  return product.batches
    .filter(batch => batch.daysLeft <= 3)
    .reduce((total, batch) => total + batch.stock, 0);
}

function matchesQuery(product, query) {
  if (!query) return true;
  return product.name.toLowerCase().includes(query)
    || product.batches.some(batch => batch.code.toLowerCase().includes(query));
}

function currentTime() {
  const parts = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date());
  const hour = parts.find(part => part.type === 'hour')?.value || '00';
  const minute = parts.find(part => part.type === 'minute')?.value || '00';
  return `${hour}:${minute}`;
}

function finderCell(x, y, left, top) {
  const dx = x - left;
  const dy = y - top;
  if (dx < 0 || dx > 6 || dy < 0 || dy > 6) return null;
  return dx === 0 || dx === 6 || dy === 0 || dy === 6 || (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4);
}

function QrPreview({ value }) {
  const cells = useMemo(() => {
    let seed = [...value].reduce((total, char) => (total * 31 + char.charCodeAt(0)) >>> 0, 371);
    const next = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 0x100000000;
    };
    const matrix = [];
    for (let y = 0; y < 29; y += 1) {
      for (let x = 0; x < 29; x += 1) {
        const fixed = finderCell(x, y, 0, 0) ?? finderCell(x, y, 22, 0) ?? finderCell(x, y, 0, 22);
        const dark = fixed === null ? next() > 0.51 : fixed;
        if (dark) matrix.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1"/>);
      }
    }
    return matrix;
  }, [value]);

  return <svg className="sd-qr-svg" viewBox="-3 -3 35 35" role="img" aria-label={`Pola QR untuk ${value}`}><rect x="-3" y="-3" width="35" height="35" fill="#fff"/><g fill="#232527">{cells}</g></svg>;
}

export default function SellerDashboardPage({ onNavigate, onLogout }) {
  const [products, setProducts] = useState(INITIAL_PRODUCTS);
  const [activeId, setActiveId] = useState(INITIAL_PRODUCTS[0].id);
  const [soldToday, setSoldToday] = useState(INITIAL_SOLD);
  const [totalSold, setTotalSold] = useState(14);
  const [revenue, setRevenue] = useState(149000);
  const [activities, setActivities] = useState(INITIAL_ACTIVITIES);
  const [query, setQuery] = useState('');
  const [saleQty, setSaleQty] = useState(1);
  const [toast, setToast] = useState('');
  const [dialog, setDialog] = useState(null);
  const [damageQty, setDamageQty] = useState(1);
  const [damageReason, setDamageReason] = useState(DAMAGE_REASONS[0]);
  const [damageError, setDamageError] = useState('');
  const toastTimer = useRef(null);
  const activitySequence = useRef(10);

  const activeProduct = products.find(product => product.id === activeId) || products[0];
  const normalizedQuery = query.trim().toLowerCase();
  const filteredProducts = products.filter(product => matchesQuery(product, normalizedQuery));
  const visibleBatches = activeProduct.batches.filter(batch => {
    if (!normalizedQuery) return true;
    return activeProduct.name.toLowerCase().includes(normalizedQuery) || batch.code.toLowerCase().includes(normalizedQuery);
  });
  const totalStock = stockOf(activeProduct);
  const priorityStock = priorityStockOf(activeProduct);
  const safeStock = totalStock - priorityStock;
  const globalStock = products.reduce((total, product) => total + stockOf(product), 0);
  const globalPriority = products.reduce((total, product) => total + priorityStockOf(product), 0);
  const activeProductCount = products.filter(product => stockOf(product) > 0).length;
  const topSeller = [...products].sort((a, b) => (soldToday[b.id] || 0) - (soldToday[a.id] || 0))[0];
  const topSellerSold = soldToday[topSeller.id] || 0;
  const maxQuickQty = Math.max(1, Math.min(12, totalStock));
  const selectedQty = Math.min(Math.max(1, saleQty), maxQuickQty);
  const qrBatch = activeProduct.batches.find(batch => batch.stock > 0) || activeProduct.batches[0];

  useEffect(() => {
    if (!normalizedQuery) return;
    if (!filteredProducts.some(product => product.id === activeId) && filteredProducts.length > 0) {
      setActiveId(filteredProducts[0].id);
      setSaleQty(1);
    }
  }, [normalizedQuery, filteredProducts, activeId]);

  useEffect(() => {
    if (!dialog) return undefined;
    const closeOnEscape = event => {
      if (event.key === 'Escape') setDialog(null);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [dialog]);

  useEffect(() => () => window.clearTimeout(toastTimer.current), []);

  function showToast(message) {
    setToast(message);
    window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(''), 2600);
  }

  function addActivity(entry) {
    activitySequence.current += 1;
    setActivities(current => [
      { id: `activity-${activitySequence.current}`, time: currentTime(), ...entry },
      ...current,
    ].slice(0, 6));
  }

  function selectProduct(id) {
    setActiveId(id);
    setSaleQty(1);
  }

  function commitSale(product, requestedQty, specificCode = null) {
    const available = specificCode
      ? product.batches.find(batch => batch.code === specificCode)?.stock || 0
      : stockOf(product);
    const qty = Math.min(requestedQty, available);
    if (qty <= 0) {
      showToast(`Stok ${product.name} sudah habis.`);
      return;
    }

    let remaining = qty;
    const touched = [];
    const nextBatches = product.batches.map(batch => {
      if (remaining <= 0) return batch;
      if (specificCode && batch.code !== specificCode) return batch;
      const taken = Math.min(batch.stock, remaining);
      if (taken <= 0) return batch;
      remaining -= taken;
      touched.push({ code: batch.code, qty: taken });
      return { ...batch, stock: batch.stock - taken };
    });

    setProducts(current => current.map(item => item.id === product.id ? { ...item, batches: nextBatches } : item));
    setSoldToday(current => ({ ...current, [product.id]: (current[product.id] || 0) + qty }));
    setTotalSold(current => current + qty);
    setRevenue(current => current + qty * product.price);
    addActivity({
      title: `Terjual ${qty}× ${product.name}`,
      sub: touched.length === 1 ? `Batch ${touched[0].code}` : `Batch ${touched[0].code} +${touched.length - 1}`,
    });
    setSaleQty(1);
    showToast(`${qty} ${product.unit} ${product.name} terjual · stok FEFO diperbarui`);
  }

  function handleQuickSell() {
    commitSale(activeProduct, selectedQty);
  }

  function handleRowSell(batch) {
    commitSale(activeProduct, 1, batch.code);
  }

  function openDamageDialog() {
    if (totalStock <= 0) {
      showToast(`Stok ${activeProduct.name} sudah habis.`);
      return;
    }
    setDamageQty(1);
    setDamageReason(DAMAGE_REASONS[0]);
    setDamageError('');
    setDialog({ type: 'damage' });
  }

  function submitDamage(event) {
    event.preventDefault();
    const qty = Math.max(1, Number(damageQty) || 1);
    if (qty > totalStock) {
      setDamageError(`Stok tersedia hanya ${totalStock} ${activeProduct.unit}.`);
      return;
    }

    let remaining = qty;
    const touched = [];
    const nextBatches = activeProduct.batches.map(batch => {
      if (remaining <= 0) return batch;
      const taken = Math.min(batch.stock, remaining);
      if (taken <= 0) return batch;
      remaining -= taken;
      touched.push({ code: batch.code, qty: taken });
      return { ...batch, stock: batch.stock - taken };
    });

    setProducts(current => current.map(item => item.id === activeProduct.id ? { ...item, batches: nextBatches } : item));
    addActivity({
      title: `Rusak ${qty}× ${activeProduct.name}`,
      sub: `Batch ${touched[0].code} · ${damageReason}`,
      tone: 'orange',
    });
    setDialog(null);
    showToast(`Laporan rusak ${qty} ${activeProduct.unit} ${activeProduct.name} dicatat.`);
  }

  function handleMatchStock() {
    showToast(`Stok ${activeProduct.name} cocok dengan catatan aplikasi (${totalStock} ${activeProduct.unit}).`);
  }

  function handleDownloadQr() {
    const svg = document.querySelector('.sd-qr-dialog .sd-qr-svg');
    if (!svg) return;
    const source = new XMLSerializer().serializeToString(svg);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${qrBatch.code}-${activeProduct.id}.svg`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    showToast(`QR ${qrBatch.code} berhasil diunduh.`);
  }

  function goTo(path) {
    if (path !== '/seller') onNavigate(path);
  }

  const navItems = [
    { label: 'Catat Penjualan', path: '/seller', icon: 'register' },
    { label: 'Terima Barang', path: '/seller/receive', icon: 'scan' },
    { label: 'Pesan Stok', path: '/seller/order', icon: 'archive', badge: 1 },
    { label: 'Profil & Warung', path: '/seller/profile', icon: 'profile' },
  ];

  return <div className="seller-dash">
    <aside className="sd-sidebar">
      <div className="sd-brand">
        <span className="sd-brand-mark"><Icon name="shop" size={14}/></span>
        <div><b>Warung Segar</b><small>Warung Bu Sari</small></div>
      </div>

      <nav className="sd-nav" aria-label="Navigasi penjual">
        {navItems.map(item => <button
          key={item.path}
          type="button"
          className={`sd-nav-item ${item.path === '/seller' ? 'is-active' : ''}`}
          aria-current={item.path === '/seller' ? 'page' : undefined}
          onClick={() => goTo(item.path)}
        >
          <Icon name={item.icon} size={11}/>
          <span>{item.label}</span>
          {item.badge ? <i className="sd-nav-badge">{item.badge}</i> : null}
        </button>)}
      </nav>

      <section className="sd-shift" aria-label="Ringkasan shift">
        <div className="sd-shift-top"><b>Shift Siang</b><span><i/> Aktif</span></div>
        <div className="sd-shift-mid"><span>Terjual hari ini</span><strong>{totalSold} unit</strong></div>
        <p>Omzet sementara: {formatRupiah(revenue)}</p>
      </section>
    </aside>

    <main className="sd-main">
      <header className="sd-topbar">
        <div className="sd-topbar-title">
          <h1>Catat Penjualan</h1>
          <p>{SHIFT_DATE} · Pantau rak &amp; urutan FEFO</p>
        </div>

        <div className="sd-topbar-actions">
          <label className="sd-search">
            <Icon name="search" size={10}/>
            <span className="sd-sr-only">Cari produk atau kode batch</span>
            <input
              type="search"
              value={query}
              placeholder="Cari produk atau kode batch..."
              onChange={event => setQuery(event.target.value)}
              onKeyDown={event => { if (event.key === 'Escape') setQuery(''); }}
            />
            {query && <button type="button" className="sd-search-clear" aria-label="Hapus pencarian" onClick={() => setQuery('')}><Icon name="close" size={7}/></button>}
          </label>
          <button type="button" className="sd-receive-btn" onClick={() => onNavigate('/seller/receive')}>
            <Icon name="scan" size={11}/>
            <span>Terima Barang</span>
          </button>
          <button type="button" className="sd-profile-btn" onClick={() => onNavigate('/seller/profile')} aria-label="Buka profil Bu Sari">
            <span className="sd-avatar">BS</span>
            <span>Bu Sari</span>
          </button>
        </div>
      </header>

      <div className="sd-content">
        <section className="sd-stats" aria-label="Ringkasan penjualan">
          <article className="sd-stat-card">
            <div>
              <span className="sd-stat-label">Total Stok di Rak</span>
              <strong className="sd-stat-value">{globalStock} unit</strong>
              <small className="sd-stat-sub">{activeProductCount} produk aktif siap jual</small>
            </div>
            <span className="sd-stat-icon green"><Icon name="clipboard" size={12}/></span>
          </article>
          <article className="sd-stat-card">
            <div>
              <span className="sd-stat-label">Prioritas Jual (FEFO)</span>
              <strong className="sd-stat-value orange">{globalPriority} unit</strong>
              <small className="sd-stat-sub">{globalPriority > 0 ? 'Kedaluwarsa dalam 3 hari' : 'Tidak ada batch mendesak'}</small>
            </div>
            <span className="sd-stat-icon orange"><Icon name="alertFill" size={12}/></span>
          </article>
          <article className="sd-stat-card">
            <div>
              <span className="sd-stat-label">Produk Terlaris</span>
              <strong className="sd-stat-value">{topSeller.name}</strong>
              <small className="sd-stat-sub green-text">{topSellerSold} {topSeller.unit} terjual hari ini</small>
            </div>
            <span className="sd-stat-icon slate"><Icon name="trending" size={12} strokeWidth={2.4}/></span>
          </article>
        </section>

        <div className="sd-left">
          <div className="sd-section-head">
            <h2>Pilih Produk</h2>
            <p>Klik produk untuk catat penjualan atau cek batch</p>
          </div>

          <div className="sd-products" role="tablist" aria-label="Pilih produk">
            {filteredProducts.map(product => {
              const stock = stockOf(product);
              const active = product.id === activeProduct.id;
              return <button
                key={product.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`sd-product ${active ? 'is-active' : ''}`}
                onClick={() => selectProduct(product.id)}
              >
                <span className="sd-product-top">
                  <span className={`sd-product-icon tone-${product.tone}`}><Icon name={product.icon} size={10}/></span>
                  <span className="sd-product-count">{stock}</span>
                </span>
                <b className="sd-product-name">{product.name}</b>
                <small className="sd-product-price">{formatRupiah(product.price)} / {product.priceUnit}</small>
              </button>;
            })}
            {filteredProducts.length === 0 && <div className="sd-empty-search">
              <b>Produk tidak ditemukan</b>
              <span>Tidak ada produk atau kode batch yang cocok dengan “{query.trim()}”.</span>
              <button type="button" onClick={() => setQuery('')}>Hapus pencarian</button>
            </div>}
          </div>

          <section className="sd-batches" aria-label="Antrean batch FEFO">
            <header className="sd-batches-head">
              <div>
                <h2>Antrean Batch FEFO</h2>
                <span className="sd-fefo-pill">Jual paling dekat dulu</span>
              </div>
              <span className="sd-batches-product">{activeProduct.name} ({visibleBatches.length} batch)</span>
            </header>

            <div className="sd-table-wrap">
              <table className="sd-batch-table">
                <thead>
                  <tr>
                    <th scope="col">Kode Batch</th>
                    <th scope="col">Kedaluwarsa</th>
                    <th scope="col">Sisa</th>
                    <th scope="col">Prioritas</th>
                    <th scope="col" className="sd-align-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleBatches.map(batch => {
                    const isPriority = batch.daysLeft <= 3;
                    return <tr key={batch.code}>
                      <td><span className="sd-batch-code">{batch.code}</span></td>
                      <td><span className="sd-batch-expiry">{batch.expires} <span>({batch.due})</span></span></td>
                      <td><strong className="sd-batch-stock">{batch.stock}</strong></td>
                      <td><span className={`sd-priority-pill ${isPriority ? 'is-priority' : 'is-safe'}`}>{isPriority ? 'Jual duluan' : 'Aman'}</span></td>
                      <td className="sd-align-right">
                        <button
                          type="button"
                          className={`sd-batch-action ${isPriority ? 'is-dark' : ''}`}
                          disabled={batch.stock <= 0}
                          onClick={() => handleRowSell(batch)}
                          aria-label={`Catat penjualan 1 ${activeProduct.unit} dari batch ${batch.code}`}
                        >{batch.stock > 0 ? '-1 Terjual' : 'Habis'}</button>
                      </td>
                    </tr>;
                  })}
                  {visibleBatches.length === 0 && <tr><td colSpan="5" className="sd-empty-row">Tidak ada batch yang cocok dengan pencarian.</td></tr>}
                </tbody>
              </table>
            </div>

            <div className="sd-batch-cards">
              {visibleBatches.map(batch => {
                const isPriority = batch.daysLeft <= 3;
                return <article className="sd-batch-card" key={batch.code}>
                  <div className="sd-batch-card-main">
                    <div className="sd-batch-card-top">
                      <span className="sd-batch-code">{batch.code}</span>
                      <span className={`sd-priority-pill ${isPriority ? 'is-priority' : 'is-safe'}`}>{isPriority ? 'Jual duluan' : 'Aman'}</span>
                    </div>
                    <div className="sd-batch-card-meta">
                      <span>{batch.expires} ({batch.due})</span>
                      <strong>{batch.stock} tersisa</strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`sd-batch-action ${isPriority ? 'is-dark' : ''}`}
                    disabled={batch.stock <= 0}
                    onClick={() => handleRowSell(batch)}
                  >{batch.stock > 0 ? '-1 Terjual' : 'Habis'}</button>
                </article>;
              })}
              {visibleBatches.length === 0 && <p className="sd-empty-row">Tidak ada batch yang cocok dengan pencarian.</p>}
            </div>
          </section>
        </div>

        <aside className="sd-right">
          <section className="sd-detail" aria-label="Kasir cepat">
            <header className="sd-detail-head">
              <span>Kasir Cepat</span>
              <span className="sd-fefo-active">FEFO Aktif</span>
            </header>
            <h2>{activeProduct.name}</h2>
            <div className="sd-detail-stock">
              <strong>{totalStock}</strong>
              <span>{activeProduct.unit} di rak</span>
            </div>

            <div className="sd-stock-split">
              <div className="sd-stock-tile priority"><span>Prioritas</span><b>{priorityStock}</b></div>
              <div className="sd-stock-tile safe"><span>Aman</span><b>{safeStock}</b></div>
            </div>

            <div className={`sd-sale-control ${totalStock <= 0 ? 'is-disabled' : ''}`}>
              <button type="button" className="sd-sale-main" disabled={totalStock <= 0} onClick={handleQuickSell}>
                <span className="sd-sale-icon"><Icon name="bag" size={9}/></span>
                <span>{totalStock > 0 ? 'Catat terjual' : 'Stok habis'}</span>
              </button>
              <label className="sd-sale-qty">
                <span className="sd-sr-only">Jumlah yang dijual</span>
                <select value={selectedQty} disabled={totalStock <= 0} onChange={event => setSaleQty(Number(event.target.value))}>
                  {Array.from({ length: maxQuickQty }, (_, index) => index + 1).map(value => <option key={value} value={value}>{value} {activeProduct.unit}</option>)}
                </select>
                <Icon name="chevronDown" size={6}/>
              </label>
            </div>

            <div className="sd-utility-row">
              <button type="button" className="sd-utility-btn" disabled={totalStock <= 0} onClick={openDamageDialog}>
                <Icon name="warning" size={10}/>
                <span>Lapor rusak</span>
              </button>
              <button type="button" className="sd-utility-btn" onClick={handleMatchStock}>
                <Icon name="checkSquare" size={10}/>
                <span>Cocokkan<br/>stok</span>
              </button>
            </div>

            <button type="button" className="sd-qr-btn" onClick={() => setDialog({ type: 'qr' })}>
              <Icon name="qr" size={10}/>
              <span>Generate QR</span>
            </button>
          </section>

          <section className="sd-activity" aria-label="Aktivitas terkini">
            <h2>Aktivitas Terkini</h2>
            <div className="sd-activity-list">
              {activities.map(activity => <article className="sd-activity-item" key={activity.id}>
                <div>
                  <b>{activity.title}</b>
                  <small className={activity.tone ? `tone-${activity.tone}` : ''}>{activity.sub}</small>
                </div>
                <time>{activity.time}</time>
              </article>)}
            </div>
          </section>
        </aside>
      </div>
    </main>

    <nav className="sd-mobile-nav" aria-label="Navigasi penjual">
      {navItems.map(item => <button
        key={item.path}
        type="button"
        className={item.path === '/seller' ? 'is-active' : ''}
        aria-current={item.path === '/seller' ? 'page' : undefined}
        onClick={() => goTo(item.path)}
      >
        <span className="sd-mobile-nav-icon"><Icon name={item.icon} size={18}/>{item.badge ? <i>{item.badge}</i> : null}</span>
        <span>{item.label === 'Catat Penjualan' ? 'Jual' : item.label === 'Profil & Warung' ? 'Profil' : item.label}</span>
      </button>)}
    </nav>

    {toast && <div className="sd-toast" role="status">{toast}</div>}

    {dialog?.type === 'damage' && <div className="sd-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setDialog(null); }}>
      <form className="sd-modal sd-damage-dialog" role="dialog" aria-modal="true" aria-labelledby="sd-damage-title" onSubmit={submitDamage}>
        <header className="sd-modal-head">
          <div>
            <span>Lapor barang rusak</span>
            <h2 id="sd-damage-title">{activeProduct.name}</h2>
          </div>
          <button type="button" className="sd-modal-close" aria-label="Tutup" onClick={() => setDialog(null)}><Icon name="close" size={12}/></button>
        </header>
        <p className="sd-modal-copy">Stok rusak akan dikurangi dari batch terdekat. Stok tersedia saat ini {totalStock} {activeProduct.unit}.</p>
        <label className="sd-modal-field">
          <span>Jumlah rusak</span>
          <input type="number" min="1" max={Math.max(1, totalStock)} value={damageQty} onChange={event => { setDamageQty(event.target.value); setDamageError(''); }} required/>
        </label>
        <label className="sd-modal-field">
          <span>Alasan</span>
          <select value={damageReason} onChange={event => setDamageReason(event.target.value)}>
            {DAMAGE_REASONS.map(reason => <option key={reason} value={reason}>{reason}</option>)}
          </select>
        </label>
        {damageError && <p className="sd-modal-error" role="alert">{damageError}</p>}
        <div className="sd-modal-actions">
          <button type="button" className="sd-modal-secondary" onClick={() => setDialog(null)}>Batal</button>
          <button type="submit" className="sd-modal-primary">Catat laporan</button>
        </div>
      </form>
    </div>}

    {dialog?.type === 'qr' && <div className="sd-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setDialog(null); }}>
      <div className="sd-modal sd-qr-dialog" role="dialog" aria-modal="true" aria-labelledby="sd-qr-title">
        <header className="sd-modal-head">
          <div>
            <span>Generate QR</span>
            <h2 id="sd-qr-title">{activeProduct.name}</h2>
          </div>
          <button type="button" className="sd-modal-close" aria-label="Tutup" onClick={() => setDialog(null)}><Icon name="close" size={12}/></button>
        </header>
        <div className="sd-qr-frame"><QrPreview value={`${qrBatch.code}-${activeProduct.id}-${totalStock}`}/></div>
        <div className="sd-qr-meta">
          <b>{qrBatch.code}</b>
          <span>Kedaluwarsa {qrBatch.expires} · sisa {qrBatch.stock} {activeProduct.unit}</span>
        </div>
        <p className="sd-modal-copy">Tempel QR ini pada rak atau kemasan agar stok mudah dipindai saat penerimaan barang.</p>
        <div className="sd-modal-actions">
          <button type="button" className="sd-modal-secondary" onClick={() => setDialog(null)}>Tutup</button>
          <button type="button" className="sd-modal-primary" onClick={handleDownloadQr}><Icon name="download" size={11}/> Unduh QR</button>
        </div>
      </div>
    </div>}
  </div>;
}
