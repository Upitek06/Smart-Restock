import { useState } from 'react';
import {
  AlertCircle,
  Bot,
  ClipboardCheck,
  History,
  Home,
  QrCode,
  ShoppingBag,
  X,
} from 'lucide-react';
import { APP_CONFIG } from '../config';
import QrScannerModal from './QrScannerModal';
import './SellerView.css';

export default function SellerView({
  dateLabel,
  store,
  batches,
  pendingShipments,
  events,
  assistantPrompt,
  onRecordOneSale,
  onReceiveByQr,
  onReportDamaged,
  onSaveReconcile,
  onReplyAssistant,
}) {
  const [activeTab, setActiveTab] = useState('beranda');
  const [assistantReply, setAssistantReply] = useState(null);
  const [showCustomReply, setShowCustomReply] = useState(false);
  const [customReplyText, setCustomReplyText] = useState('');

  const [showScanner, setShowScanner] = useState(false);
  const [showDamagedModal, setShowDamagedModal] = useState(false);
  const [damagedQty, setDamagedQty] = useState(1);
  const [damagedReason, setDamagedReason] = useState('Segel tutup bocor');

  const [reconcileDraft, setReconcileDraft] = useState({});
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((current) => (current === msg ? '' : current));
    }, 2500);
  };

  const sortedBatches = [...batches].sort(
    (a, b) => a.days_remaining - b.days_remaining
  );

  const nearExpiryBatches = sortedBatches.filter(
    (b) => b.days_remaining <= APP_CONFIG.nearExpiryDays && b.qty_available > 0
  );
  const freshBatches = sortedBatches.filter(
    (b) => b.days_remaining > APP_CONFIG.nearExpiryDays && b.qty_available > 0
  );

  const nearExpiryQty = nearExpiryBatches.reduce(
    (sum, b) => sum + b.qty_available,
    0
  );
  const freshQty = freshBatches.reduce((sum, b) => sum + b.qty_available, 0);
  const totalQty = nearExpiryQty + freshQty;

  const nearPercent = totalQty > 0 ? (nearExpiryQty / totalQty) * 100 : 0;
  const freshPercent = totalQty > 0 ? (freshQty / totalQty) * 100 : 0;

  const nearestDaysLabel =
    nearExpiryBatches[0]?.expires_label || `${APP_CONFIG.nearExpiryDays} hari lagi`;

  const handleSaleClick = () => {
    const ok = onRecordOneSale();
    if (ok) {
      showToast(`1 ${APP_CONFIG.unitLabel} terjual dicatat (FEFO)`);
    }
  };

  const handleQrDetected = (qrCode) => {
    const result = onReceiveByQr(qrCode);
    setShowScanner(false);
    showToast(result.message);
  };

  const handleDamagedSubmit = (e) => {
    e.preventDefault();
    const qty = Math.max(1, Number(damagedQty) || 1);
    const actual = onReportDamaged(qty, damagedReason);
    if (actual > 0) {
      setShowDamagedModal(false);
      setDamagedQty(1);
      showToast(`${actual} ${APP_CONFIG.unitLabel} rusak dilaporkan`);
    }
  };

  const handleQuickReply = (replyText) => {
    setAssistantReply(replyText);
    setShowCustomReply(false);
    onReplyAssistant(replyText);
    showToast(`Balasan "${replyText}" dikirim`);
  };

  const handleCustomReplySubmit = (e) => {
    e.preventDefault();
    if (!customReplyText.trim()) return;
    handleQuickReply(customReplyText.trim());
    setCustomReplyText('');
  };

  const handleReconcileStep = (batchId, currentQty, delta) => {
    const base =
      reconcileDraft[batchId] !== undefined
        ? reconcileDraft[batchId]
        : currentQty;
    const nextVal = Math.max(0, base + delta);
    setReconcileDraft((prev) => ({ ...prev, [batchId]: nextVal }));
  };

  const handleSaveReconcileClick = () => {
    const changed = onSaveReconcile(reconcileDraft);
    setReconcileDraft({});
    showToast(
      changed > 0 ? 'Pencocokan stok disimpan' : 'Stok sudah sesuai hitungan'
    );
    setActiveTab('beranda');
  };

  const scannerQuickOptions = pendingShipments.map((s) => ({
    code: s.qr_code,
    label: `Kiriman ${s.id} · Batch ${s.batch_id} (+${s.qty} ${APP_CONFIG.unitLabel})`,
  }));

  return (
    <div className="phone-shell">
      {/* Header */}
      <header className="seller-header">
        <div>
          <h1 className="seller-store-name">{store.name}</h1>
          <p className="seller-date">{dateLabel}</p>
        </div>
        <span className="status-pill safe">
          {store.condition_label} · ~{store.daily_sales_rate}/hari
        </span>
      </header>

      {/* Main Content */}
      <main className="seller-main">
        {activeTab === 'beranda' ? (
          <>
            {/* Incoming shipment alert */}
            {pendingShipments.length > 0 && (
              <div className="incoming-banner">
                <span>
                  <strong>{pendingShipments.length} kiriman</strong> menunggu
                  scan QR masuk
                </span>
                <button
                  type="button"
                  className="btn-text-link"
                  onClick={() => setShowScanner(true)}
                >
                  Scan QR →
                </button>
              </div>
            )}

            {/* Stock Summary Card */}
            <div className="stock-card-panel">
              <div className="stock-label">
                <span>{APP_CONFIG.shortProductLabel}</span>
                <span>FEFO aktif</span>
              </div>

              <div className="stock-hero-row">
                <span className="stock-hero-number">{totalQty}</span>
                <span className="stock-hero-unit">{APP_CONFIG.unitLabel}</span>
              </div>

              <div className="stock-bar" aria-hidden="true">
                {totalQty > 0 && (
                  <>
                    {nearExpiryQty > 0 && (
                      <div
                        className="stock-bar-near"
                        style={{ width: `${nearPercent}%` }}
                      />
                    )}
                    {freshQty > 0 && (
                      <div
                        className="stock-bar-fresh"
                        style={{ width: `${freshPercent}%` }}
                      />
                    )}
                  </>
                )}
              </div>

              <div className="stock-breakdown">
                <div className="stock-row">
                  <span className="stock-row-label-near">
                    Jual dulu, {nearestDaysLabel}
                  </span>
                  <span className="stock-row-qty">
                    {nearExpiryQty} {APP_CONFIG.unitLabel}
                  </span>
                </div>
                <div className="stock-row">
                  <span className="stock-row-label-fresh">Masih segar</span>
                  <span className="stock-row-qty">
                    {freshQty} {APP_CONFIG.unitLabel}
                  </span>
                </div>
              </div>
            </div>

            {/* Primary CTA */}
            <button
              type="button"
              className="btn-primary-sale"
              disabled={totalQty <= 0}
              onClick={handleSaleClick}
            >
              <ShoppingBag size={18} />
              <span>Catat 1 terjual</span>
            </button>

            {/* Secondary CTAs */}
            <div className="secondary-actions-grid">
              <button
                type="button"
                className="btn-secondary-outline"
                onClick={() => setShowScanner(true)}
              >
                <QrCode size={16} />
                <span>Terima barang</span>
              </button>
              <button
                type="button"
                className="btn-secondary-outline"
                disabled={totalQty <= 0}
                onClick={() => setShowDamagedModal(true)}
              >
                <AlertCircle size={16} />
                <span>Lapor rusak</span>
              </button>
            </div>

            {/* Assistant Card */}
            <div className="assistant-card">
              <div className="assistant-label">
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Bot size={15} /> Asisten
                </span>
                {assistantReply && (
                  <button
                    type="button"
                    className="btn-text-link"
                    onClick={() => setShowCustomReply((prev) => !prev)}
                  >
                    {showCustomReply ? 'Tutup' : 'Balas lain'}
                  </button>
                )}
              </div>
              <p className="assistant-message">{assistantPrompt.message}</p>

              {!assistantReply ? (
                <div className="assistant-actions">
                  {assistantPrompt.quick_replies.map((reply) => (
                    <button
                      key={reply}
                      type="button"
                      className="btn-assistant-reply"
                      onClick={() => handleQuickReply(reply)}
                    >
                      {reply}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="assistant-replied-box">
                  <span>
                    Jawaban Anda: <strong>{assistantReply}</strong>
                  </span>
                  <button
                    type="button"
                    className="btn-text-link"
                    onClick={() => setAssistantReply(null)}
                  >
                    Ubah
                  </button>
                </div>
              )}

              {showCustomReply && (
                <form
                  className="assistant-chat-form"
                  onSubmit={handleCustomReplySubmit}
                >
                  <input
                    type="text"
                    className="assistant-chat-input"
                    placeholder="Tulis catatan untuk pabrik..."
                    value={customReplyText}
                    onChange={(e) => setCustomReplyText(e.target.value)}
                  />
                  <button type="submit" className="btn-assistant-reply">
                    Kirim
                  </button>
                </form>
              )}
            </div>
          </>
        ) : activeTab === 'cek_stok' ? (
          <div>
            <h2 className="section-title">Cocokkan stok fisik</h2>
            <p className="section-subtitle">
              Urutan FEFO (kedaluwarsa terdekat di atas)
            </p>

            {sortedBatches.length === 0 ? (
              <div className="empty-state-box">
                Belum ada stok susu di warung saat ini.
              </div>
            ) : (
              <>
                {sortedBatches.map((batch) => {
                  const currentVal =
                    reconcileDraft[batch.batch_id] !== undefined
                      ? reconcileDraft[batch.batch_id]
                      : batch.qty_available;
                  const isNear =
                    batch.days_remaining <= APP_CONFIG.nearExpiryDays;

                  return (
                    <div key={batch.id} className="batch-card">
                      <div>
                        <p className="batch-id">Batch {batch.batch_id}</p>
                        <p
                          className="batch-exp"
                          style={{
                            color: isNear
                              ? 'var(--accent-warning)'
                              : 'var(--accent-fresh)',
                          }}
                        >
                          Sisa umur: {batch.expires_label}
                        </p>
                      </div>
                      <div className="stepper">
                        <button
                          type="button"
                          className="stepper-btn"
                          onClick={() =>
                            handleReconcileStep(
                              batch.batch_id,
                              batch.qty_available,
                              -1
                            )
                          }
                        >
                          −
                        </button>
                        <span className="stepper-val">{currentVal}</span>
                        <button
                          type="button"
                          className="stepper-btn"
                          onClick={() =>
                            handleReconcileStep(
                              batch.batch_id,
                              batch.qty_available,
                              1
                            )
                          }
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
                <button
                  type="button"
                  className="btn-primary-sale"
                  style={{ marginTop: 12 }}
                  onClick={handleSaveReconcileClick}
                >
                  Simpan pencocokan
                </button>
              </>
            )}
          </div>
        ) : (
          <div>
            <h2 className="section-title">Riwayat stok</h2>
            <p className="section-subtitle">
              Catatan transaksi dan kiriman {store.name}
            </p>

            {events.length === 0 ? (
              <div className="empty-state-box">
                Belum ada riwayat transaksi.
              </div>
            ) : (
              <div>
                {events.map((evt) => (
                  <div key={evt.id} className="history-item">
                    <div>
                      <p className="history-note">{evt.note}</p>
                      <p className="history-meta">
                        {evt.created_at}
                        {evt.batch_id !== '-' ? ` · Batch ${evt.batch_id}` : ''}
                      </p>
                    </div>
                    {evt.qty_delta !== 0 && (
                      <span
                        className="history-delta"
                        style={{
                          color:
                            evt.qty_delta > 0
                              ? 'var(--accent-fresh)'
                              : 'var(--text-primary)',
                        }}
                      >
                        {evt.qty_delta > 0
                          ? `+${evt.qty_delta}`
                          : evt.qty_delta}{' '}
                        {APP_CONFIG.unitLabel}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {toast && (
          <div className="toast-banner" role="status">
            <span>{toast}</span>
          </div>
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="bottom-nav" aria-label="Navigasi penjual">
        <button
          type="button"
          className={`bottom-nav-item ${
            activeTab === 'beranda' ? 'active' : ''
          }`}
          onClick={() => setActiveTab('beranda')}
        >
          <Home size={18} />
          <span>Beranda</span>
        </button>
        <button
          type="button"
          className={`bottom-nav-item ${
            activeTab === 'cek_stok' ? 'active' : ''
          }`}
          onClick={() => setActiveTab('cek_stok')}
        >
          <ClipboardCheck size={18} />
          <span>Cek stok</span>
        </button>
        <button
          type="button"
          className={`bottom-nav-item ${
            activeTab === 'riwayat' ? 'active' : ''
          }`}
          onClick={() => setActiveTab('riwayat')}
        >
          <History size={18} />
          <span>Riwayat</span>
        </button>
      </nav>

      {/* Working QR Scanner Modal */}
      {showScanner && (
        <QrScannerModal
          title="Terima Barang (Scan QR)"
          subtitle="Pindai QR surat jalan dari pabrik untuk memasukkan stok batch."
          quickOptions={scannerQuickOptions}
          onDetected={handleQrDetected}
          onClose={() => setShowScanner(false)}
        />
      )}

      {/* Report Damaged Modal */}
      {showDamagedModal && (
        <div
          className="modal-backdrop"
          onClick={() => setShowDamagedModal(false)}
        >
          <div
            className="modal-panel"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Lapor susu rusak</h3>
                <p className="modal-sub">
                  Stok akan dikurangi sesuai aturan FEFO.
                </p>
              </div>
              <button
                type="button"
                className="icon-close-btn"
                onClick={() => setShowDamagedModal(false)}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleDamagedSubmit}>
              <div className="form-field">
                <label className="form-label" htmlFor="damaged-qty">
                  Jumlah rusak (maks. {totalQty} {APP_CONFIG.unitLabel})
                </label>
                <input
                  id="damaged-qty"
                  type="number"
                  min={1}
                  max={Math.max(1, totalQty)}
                  className="form-input"
                  value={damagedQty}
                  onChange={(e) => setDamagedQty(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label className="form-label" htmlFor="damaged-reason">
                  Keterangan
                </label>
                <input
                  id="damaged-reason"
                  type="text"
                  className="form-input"
                  value={damagedReason}
                  onChange={(e) => setDamagedReason(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="btn-primary-sale"
                style={{ marginBottom: 0 }}
              >
                Simpan laporan rusak
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
