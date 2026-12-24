import { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  LayoutGrid,
  MapPin,
  Package,
  QrCode,
  TrendingUp,
} from 'lucide-react';
import { APP_CONFIG } from '../config';
import QrCodeSvg from './QrCodeSvg';
import './FactoryDashboard.css';

const NAV_ITEMS = [
  { id: 'ringkasan', label: 'Ringkasan', icon: LayoutGrid },
  { id: 'toko', label: 'Peta & Toko', icon: MapPin },
  { id: 'batch', label: 'Batch & QR', icon: QrCode },
  { id: 'riwayat', label: 'Riwayat Asisten', icon: Bot },
];

function formatRupiah(amount) {
  return `Rp${Math.abs(amount).toLocaleString('id-ID')}`;
}

function getStatusVariant(status) {
  if (
    status === 'MERAH_OVERSTOCK_NEAR_EXP' ||
    status === 'MERAH_KRITIS'
  ) {
    return 'danger';
  }
  if (status === 'KUNING_MENIPIS') return 'warning';
  if (status === 'ABU_PERLU_VERIFIKASI' || status === 'ABU_TUTUP_TERJADWAL') {
    return 'muted';
  }
  return 'safe';
}

function getPinColor(status) {
  const variant = getStatusVariant(status);
  if (variant === 'danger') return '#b91c1c';
  if (variant === 'warning') return '#d97706';
  if (variant === 'muted') return '#64748b';
  return '#15803d';
}

function getInitials(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
}

export default function FactoryDashboard({
  dateLabel,
  stores,
  sellerStore,
  sellerTotalStock,
  proposal,
  batches,
  shipments,
  contextNotes,
  agentLogs,
  onApproveProposal,
  onRejectProposal,
  onUpdateProposalQty,
  onCreateBatchAndShipment,
  onConfirmContext,
  onInspectBatchInBuyer,
}) {
  const [activeNav, setActiveNav] = useState('ringkasan');
  const [highlightApproval, setHighlightApproval] = useState(false);
  const approvalRef = useRef(null);
  const [isEditingQty, setIsEditingQty] = useState(false);
  const [draftQty, setDraftQty] = useState(proposal?.qty || 20);
  const [selectedMapStoreId, setSelectedMapStoreId] = useState(stores[0]?.id);

  const [newBatchQty, setNewBatchQty] = useState(20);
  const [newBatchTarget, setNewBatchTarget] = useState(sellerStore.id);
  const [latestCreatedQr, setLatestCreatedQr] = useState(
    shipments[0] || {
      batch_id: batches[0]?.id,
      qr_code: batches[0]?.qr_code,
      qty: batches[0]?.total_qty,
      store_name: sellerStore.name,
    }
  );
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? '' : curr));
    }, 2600);
  };

  const totalPartnerStock =
    stores.reduce((sum, s) => sum + s.stock_qty, 0) + sellerTotalStock;
  const attentionCount = stores.filter(
    (s) => getStatusVariant(s.status) === 'danger' || getStatusVariant(s.status) === 'muted'
  ).length;
  const pendingCount = proposal?.status === 'menunggu_persetujuan' ? 1 : 0;

  const milkValue = proposal ? proposal.qty * APP_CONFIG.unitPrice : 0;
  const shippingCost = APP_CONFIG.shippingCost;
  const netSavings = milkValue - shippingCost;

  const selectedMapStore =
    stores.find((s) => s.id === selectedMapStoreId) || stores[0];

  const handleSaveQty = () => {
    const cleanQty = Math.max(1, Number(draftQty) || 1);
    onUpdateProposalQty(cleanQty);
    setIsEditingQty(false);
    showToast(`Jumlah usulan diubah ke ${cleanQty} ${APP_CONFIG.unitLabel}`);
  };

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    const qty = Math.max(1, Number(newBatchQty) || 1);
    const created = onCreateBatchAndShipment(newBatchTarget, qty);
    setLatestCreatedQr(created);
    showToast(`Batch ${created.batch_id} & QR siap dipindai`);
  };

  const focusApprovalCard = () => {
    setHighlightApproval(true);
    approvalRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => setHighlightApproval(false), 1800);
  };

  return (
    <div className="factory-shell">
      {/* Mobile Nav Tabs (< 768px) */}
      <nav className="factory-mobile-tabs" aria-label="Menu pabrik">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const focusApprovalCard = () => {
    setHighlightApproval(true);
    approvalRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => setHighlightApproval(false), 1800);
  };

  return (
            <button
              key={item.id}
              type="button"
              className={`factory-mobile-tab ${
                activeNav === item.id ? 'active' : ''
              }`}
              onClick={() => setActiveNav(item.id)}
            >
              <Icon size={15} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Desktop Sidebar (>= 768px) */}
      <aside className="factory-sidebar">
        <p className="factory-sidebar-label">Menu Pabrik</p>
        <nav className="factory-nav-list" aria-label="Menu samping pabrik">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const focusApprovalCard = () => {
    setHighlightApproval(true);
    approvalRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => setHighlightApproval(false), 1800);
  };

  return (
              <button
                key={item.id}
                type="button"
                className={`factory-nav-item ${
                  activeNav === item.id ? 'active' : ''
                }`}
                onClick={() => setActiveNav(item.id)}
              >
                <Icon size={17} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="factory-main">
        <div className="factory-page-header">
          <h1 className="factory-page-title">
            {activeNav === 'ringkasan'
              ? 'Ringkasan hari ini'
              : NAV_ITEMS.find((n) => n.id === activeNav)?.label}
          </h1>
          <span className="factory-page-date">{dateLabel}</span>
        </div>

        {activeNav === 'ringkasan' && (
          <>
            {/* KPI Summary Strip */}
            <div className="kpi-grid">
              <div className="kpi-card">
                <p className="kpi-label">
                  <span>Total Stok Mitra</span>
                  <span className="kpi-icon-badge slate">
                    <Package size={16} />
                  </span>
                </p>
                <p className="kpi-value">
                  {totalPartnerStock} {APP_CONFIG.unitLabel}
                </p>
                <p className="kpi-sub">Tersebar di {stores.length + 1} toko</p>
              </div>

              <button
                type="button"
                className="kpi-card clickable"
                onClick={() => setActiveNav('toko')}
              >
                <p className="kpi-label">
                  <span>Perlu Perhatian</span>
                  <span className="kpi-icon-badge amber">
                    <AlertTriangle size={16} />
                  </span>
                </p>
                <p className="kpi-value">{attentionCount} toko</p>
                <p className="kpi-sub">Lihat di Peta & Toko →</p>
              </button>

              <button
                type="button"
                className="kpi-card clickable"
                onClick={focusApprovalCard}
              >
                <p className="kpi-label">
                  <span>Usulan Transfer</span>
                  <span className="kpi-icon-badge blue">
                    <ArrowRight size={16} />
                  </span>
                </p>
                <p className="kpi-value">{pendingCount} menunggu</p>
                <p className="kpi-sub">Tinjau persetujuan ↓</p>
              </button>

              <div className="kpi-card">
                <p className="kpi-label">
                  <span>Potensi Hemat</span>
                  <span className="kpi-icon-badge green">
                    <TrendingUp size={16} />
                  </span>
                </p>
                <p className="kpi-value" style={{ color: 'var(--accent-fresh)' }}>
                  {proposal ? formatRupiah(netSavings) : 'Rp0'}
                </p>
                <p className="kpi-sub">Setelah ongkir Rp25.000</p>
              </div>
            </div>

            <div className="factory-summary-grid">
              {/* Store Status Table */}
              <div className="factory-card">
                <div className="factory-card-header">
                  <h2 className="factory-card-title">Status Toko Mitra</h2>
                  <span className="mobile-store-sub">
                    Diperbarui otomatis (FEFO)
                  </span>
                </div>

                <table className="desktop-store-table">
                  <thead>
                    <tr>
                      <th>Toko</th>
                      <th>Stok</th>
                      <th>Laku / hari</th>
                      <th>Kondisi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stores.map((st) => (
                      <tr
                        key={st.id}
                        style={{ cursor: 'pointer' }}
                        onClick={() => {
                          setSelectedMapStoreId(st.id);
                          setActiveNav('toko');
                        }}
                      >
                        <td>
                          <div className="store-cell-wrap">
                            <span className="store-avatar">
                              {getInitials(st.short_name || st.name)}
                            </span>
                            <div>
                              <div style={{ fontWeight: 600 }}>
                                {st.short_name || st.name}
                              </div>
                              <div className="mobile-store-sub">{st.address}</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ fontWeight: 600 }}>{st.stock_qty}</td>
                        <td>{st.daily_sales_rate}</td>
                        <td>
                          <span
                            className={`status-pill ${getStatusVariant(
                              st.status
                            )}`}
                          >
                            {st.condition_label}
                          </span>
                        </td>
                      </tr>
                    ))}
                    <tr>
                      <td>
                        <div className="store-cell-wrap">
                          <span className="store-avatar">
                            {getInitials(sellerStore.name)}
                          </span>
                          <div>
                            <div style={{ fontWeight: 600 }}>{sellerStore.name}</div>
                            <div className="mobile-store-sub">
                              {sellerStore.address}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td style={{ fontWeight: 600 }}>{sellerTotalStock}</td>
                      <td>{sellerStore.daily_sales_rate}</td>
                      <td>
                        <span className="status-pill safe">
                          {sellerStore.condition_label}
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>

                {/* Mobile List */}
                <div className="mobile-store-list">
                  {stores.map((st) => (
                    <div key={st.id} className="mobile-store-row">
                      <div className="mobile-store-top">
                        <span className="mobile-store-name">
                          {st.short_name || st.name}
                        </span>
                        <span
                          className={`status-pill ${getStatusVariant(
                            st.status
                          )}`}
                        >
                          {st.condition_label}
                        </span>
                      </div>
                      <span className="mobile-store-sub">
                        Stok: {st.stock_qty} {APP_CONFIG.unitLabel} · Laku{' '}
                        {st.daily_sales_rate}/hari
                      </span>
                    </div>
                  ))}
                  <div className="mobile-store-row">
                    <div className="mobile-store-top">
                      <span className="mobile-store-name">
                        {sellerStore.name}
                      </span>
                      <span className="status-pill safe">
                        {sellerStore.condition_label}
                      </span>
                    </div>
                    <span className="mobile-store-sub">
                      Stok: {sellerTotalStock} {APP_CONFIG.unitLabel} · Laku{' '}
                      {sellerStore.daily_sales_rate}/hari
                    </span>
                  </div>
                </div>
              </div>

              {/* Right Column: Approval Card */}
              <div ref={approvalRef}>
                {!proposal ? (
                  <div className="approval-card">
                    <p className="approval-eyebrow">Status Transfer</p>
                    <p className="approval-reason" style={{ marginBottom: 0 }}>
                      Tidak ada usulan pemindahan stok yang menunggu.
                    </p>
                  </div>
                ) : proposal.status === 'disetujui' ? (
                  <div
                    className="approval-card"
                    style={{
                      borderColor: '#bbf7d0',
                      backgroundColor: '#f0fdf4',
                    }}
                  >
                    <p
                      className="approval-eyebrow"
                      style={{ color: '#15803d', display: 'flex', alignItems: 'center', gap: 6 }}
                    >
                      <CheckCircle2 size={15} /> Disetujui
                    </p>
                    <h3 className="approval-title">
                      Pindahkan {proposal.qty} {APP_CONFIG.unitLabel},{' '}
                      {proposal.from_store_name} ke {proposal.to_store_name}
                    </h3>
                    <p className="approval-reason" style={{ marginBottom: 0 }}>
                      Stok telah diperbarui dan perintah pengiriman ke{' '}
                      {proposal.to_store_name} sedang berjalan.
                    </p>
                  </div>
                ) : proposal.status === 'ditolak' ? (
                  <div
                    className="approval-card"
                    style={{
                      borderColor: '#fecaca',
                      backgroundColor: '#fef2f2',
                    }}
                  >
                    <p className="approval-eyebrow" style={{ color: '#b91c1c' }}>
                      Ditolak
                    </p>
                    <h3 className="approval-title">
                      Pindahkan {proposal.qty} {APP_CONFIG.unitLabel},{' '}
                      {proposal.from_store_name} ke {proposal.to_store_name}
                    </h3>
                    <p className="approval-reason" style={{ marginBottom: 0 }}>
                      Usulan dibatalkan oleh admin pabrik. Tidak ada stok yang
                      berpindah.
                    </p>
                  </div>
                ) : (
                  <div
                    className={`approval-card ${
                      highlightApproval ? 'approval-card-highlight' : ''
                    }`}
                  >
                    <p className="approval-eyebrow">Menunggu persetujuan</p>
                    <div className="route-pill">
                      <span>{proposal.from_store_name}</span>
                      <ArrowRight size={14} color="#64748b" />
                      <span>{proposal.to_store_name}</span>
                      <span style={{ color: '#64748b', fontWeight: 500 }}>
                        · {String(proposal.distance_km).replace('.', ',')} km
                      </span>
                    </div>
                    <h3 className="approval-title">
                      Pindahkan {proposal.qty} {APP_CONFIG.unitLabel}
                    </h3>
                    <p className="approval-reason">{proposal.reason_text}</p>

                    {isEditingQty && (
                      <div className="edit-qty-box">
                        <span>Jumlah:</span>
                        <input
                          type="number"
                          min={1}
                          max={24}
                          className="edit-qty-input"
                          value={draftQty}
                          onChange={(e) => setDraftQty(e.target.value)}
                        />
                        <button
                          type="button"
                          className="btn-outline-sm"
                          style={{ padding: '6px 10px' }}
                          onClick={handleSaveQty}
                        >
                          Simpan
                        </button>
                      </div>
                    )}

                    <div className="approval-breakdown">
                      <div className="approval-line">
                        <span>Nilai susu ({proposal.qty} × Rp12.000)</span>
                        <span>{formatRupiah(milkValue)}</span>
                      </div>
                      <div className="approval-line">
                        <span>
                          Ongkir,{' '}
                          {String(proposal.distance_km).replace('.', ',')} km
                        </span>
                        <span>-{formatRupiah(shippingCost)}</span>
                      </div>
                      <div className="approval-divider" />
                      <div className="approval-net-row">
                        <span>Hemat bersih</span>
                        <span>{formatRupiah(netSavings)}</span>
                      </div>
                    </div>

                    <div className="approval-actions">
                      <button
                        type="button"
                        className="btn-approve"
                        onClick={() => {
                          onApproveProposal();
                          showToast('Transfer stok disetujui');
                        }}
                      >
                        Setujui
                      </button>
                      <button
                        type="button"
                        className="btn-outline-sm"
                        onClick={() => {
                          setDraftQty(proposal.qty);
                          setIsEditingQty((p) => !p);
                        }}
                      >
                        Ubah
                      </button>
                      <button
                        type="button"
                        className="btn-outline-sm"
                        onClick={() => {
                          onRejectProposal();
                          showToast('Usulan transfer ditolak');
                        }}
                      >
                        Tolak
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {activeNav === 'toko' && (
          <div className="panel-grid-2">
            <div className="panel-box">
              <h2 className="panel-box-title">Peta Status Toko (Bogor)</h2>
              <p className="panel-box-sub">
                Radius redistribusi maksimal {APP_CONFIG.maxRedistributionKm} km.
                Klik pin toko untuk detail.
              </p>

              <div className="map-container">
                <svg
                  viewBox="0 0 380 280"
                  width="100%"
                  style={{ display: 'block' }}
                >
                  {/* Background street grid */}
                  <rect width="380" height="280" fill="#f8fafc" />
                  <path
                    d="M0 70 H380 M0 150 H380 M0 230 H380 M80 0 V280 M190 0 V280 M300 0 V280"
                    stroke="#e2e8f0"
                    strokeWidth="1.5"
                  />
                  {/* River / Kebun Raya area */}
                  <path
                    d="M150 110 Q190 140 220 185"
                    stroke="#bae6fd"
                    strokeWidth="10"
                    fill="none"
                    strokeLinecap="round"
                  />
                  {/* 5km radius ring */}
                  <circle
                    cx="190"
                    cy="140"
                    r="112"
                    fill="rgba(29, 78, 216, 0.03)"
                    stroke="#94a3b8"
                    strokeDasharray="5 5"
                    strokeWidth="1.2"
                  />
                  {/* Transfer arc Toko A -> Toko B */}
                  <path
                    d="M130 95 Q208 75 285 125"
                    stroke="#b45309"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                    fill="none"
                  />
                  {/* Store Pins */}
                  {stores.map((st) => {
                    const color = getPinColor(st.status);
                    const isSelected = st.id === selectedMapStore?.id;
                    const focusApprovalCard = () => {
    setHighlightApproval(true);
    approvalRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => setHighlightApproval(false), 1800);
  };

  return (
                      <g
                        key={st.id}
                        style={{ cursor: 'pointer' }}
                        onClick={() => setSelectedMapStoreId(st.id)}
                      >
                        {isSelected && (
                          <circle
                            cx={st.map_x}
                            cy={st.map_y}
                            r="16"
                            fill={color}
                            opacity="0.18"
                          />
                        )}
                        <circle
                          cx={st.map_x}
                          cy={st.map_y}
                          r="8"
                          fill={color}
                          stroke="#ffffff"
                          strokeWidth="2.5"
                        />
                        <text
                          x={st.map_x}
                          y={st.map_y + 21}
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight="600"
                          fill="#0f172a"
                        >
                          {st.short_name || st.name}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="map-legend">
                <span>
                  <span className="legend-dot" style={{ background: '#b91c1c' }} />
                  Kritis / Terancam basi
                </span>
                <span>
                  <span className="legend-dot" style={{ background: '#d97706' }} />
                  Menipis
                </span>
                <span>
                  <span className="legend-dot" style={{ background: '#64748b' }} />
                  Perlu verifikasi
                </span>
                <span>
                  <span className="legend-dot" style={{ background: '#15803d' }} />
                  Aman
                </span>
              </div>

              {selectedMapStore && (
                <div
                  style={{
                    marginTop: 14,
                    padding: 12,
                    background: '#f8fafc',
                    borderRadius: 10,
                    border: '1px solid var(--border-subtle)',
                  }}
                >
                  <div className="mobile-store-top">
                    <span className="mobile-store-name">
                      {selectedMapStore.name}
                    </span>
                    <span
                      className={`status-pill ${getStatusVariant(
                        selectedMapStore.status
                      )}`}
                    >
                      {selectedMapStore.condition_label}
                    </span>
                  </div>
                  <p className="mobile-store-sub" style={{ margin: '4px 0 0' }}>
                    {selectedMapStore.address} · Stok {selectedMapStore.stock_qty}{' '}
                    {APP_CONFIG.unitLabel} · Laku{' '}
                    {selectedMapStore.daily_sales_rate}/hari
                  </p>
                </div>
              )}
            </div>

            <div className="panel-box">
              <h2 className="panel-box-title">Catatan Konteks Toko</h2>
              <p className="panel-box-sub">
                Catatan dari chat penjual berlaku setelah dikonfirmasi admin.
              </p>
              {contextNotes.map((ctx) => (
                <div
                  key={ctx.id}
                  className="mobile-store-row"
                  style={{ paddingLeft: 0, paddingRight: 0 }}
                >
                  <div className="mobile-store-top">
                    <span className="mobile-store-name">{ctx.store_name}</span>
                    {ctx.confirmed_by_human ? (
                      <span className="status-pill safe">Dikonfirmasi</span>
                    ) : (
                      <button
                        type="button"
                        className="btn-outline-sm"
                        style={{ padding: '4px 10px', fontSize: 12 }}
                        onClick={() => {
                          onConfirmContext(ctx.id);
                          showToast('Catatan toko dikonfirmasi');
                        }}
                      >
                        Konfirmasi
                      </button>
                    )}
                  </div>
                  <span className="mobile-store-sub">{ctx.note}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeNav === 'batch' && (
          <div className="panel-grid-2">
            <div className="panel-box">
              <h2 className="panel-box-title">Buat Batch & Kiriman QR</h2>
              <p className="panel-box-sub">
                QR yang dibuat langsung bisa dipindai di Aplikasi Penjual maupun
                Cek QR Pembeli.
              </p>

              <form onSubmit={handleCreateSubmit}>
                <div className="form-field">
                  <label className="form-label" htmlFor="batch-target">
                    Toko tujuan pengiriman
                  </label>
                  <select
                    id="batch-target"
                    className="form-input"
                    value={newBatchTarget}
                    onChange={(e) => setNewBatchTarget(e.target.value)}
                  >
                    <option value={sellerStore.id}>{sellerStore.name}</option>
                    {stores.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="batch-qty">
                    Jumlah ({APP_CONFIG.unitLabel})
                  </label>
                  <input
                    id="batch-qty"
                    type="number"
                    min={1}
                    className="form-input"
                    value={newBatchQty}
                    onChange={(e) => setNewBatchQty(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  className="btn-approve"
                  style={{ width: '100%' }}
                >
                  <QrCode size={16} />
                  <span>Buat Batch & Generate QR</span>
                </button>
              </form>
            </div>

            <div className="panel-box">
              <h2 className="panel-box-title">QR Code Aktif</h2>
              <p className="panel-box-sub">
                Pindai QR ini di tab Aplikasi Penjual (Terima barang) atau Cek
                QR Pembeli.
              </p>

              {latestCreatedQr && (
                <div className="qr-display-card">
                  <QrCodeSvg value={latestCreatedQr.qr_code} size={156} />
                  <span className="qr-code-pill">
                    {latestCreatedQr.qr_code}
                  </span>
                  <div className="mobile-store-sub">
                    Batch <strong>{latestCreatedQr.batch_id}</strong> ·{' '}
                    {latestCreatedQr.qty} {APP_CONFIG.unitLabel} →{' '}
                    {latestCreatedQr.store_name}
                  </div>
                  <button
                    type="button"
                    className="btn-outline-sm"
                    onClick={() =>
                      onInspectBatchInBuyer(latestCreatedQr.batch_id)
                    }
                  >
                    Lihat di Halaman Pembeli →
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {activeNav === 'riwayat' && (
          <div className="panel-box">
            <h2 className="panel-box-title">Riwayat Asisten AI</h2>
            <p className="panel-box-sub">
              Log pemicu dan usulan asisten (maksimal 4 panggilan tool per
              pemicu).
            </p>
            {agentLogs.map((log) => (
              <div
                key={log.id}
                className="mobile-store-row"
                style={{ paddingLeft: 0, paddingRight: 0 }}
              >
                <div className="mobile-store-top">
                  <span className="mobile-store-name">
                    {log.store_name || 'Sistem'} · {log.trigger}
                  </span>
                  <span className="mobile-store-sub">{log.created_at}</span>
                </div>
                <span className="mobile-store-sub">{log.message}</span>
              </div>
            ))}
          </div>
        )}

        {toast && (
          <div
            className="toast-banner"
            style={{ position: 'fixed', right: 24, bottom: 24, zIndex: 50 }}
          >
            <span>{toast}</span>
          </div>
        )}
      </main>
    </div>
  );
}
