import { useState } from 'react';
import { HelpCircle, Menu, Milk, X } from 'lucide-react';
import { APP_CONFIG } from './config';
import { initialMockData } from './mockData';
import SellerView from './components/SellerView';
import FactoryDashboard from './components/FactoryDashboard';
import BuyerQrView from './components/BuyerQrView';

function formatTimeNow() {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export default function App() {
  const [roleView, setRoleView] = useState('pabrik'); // 'pabrik' | 'penjual' | 'pembeli'
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  // Shared live state across Pabrik, Penjual, and Pembeli
  const [dashboardStores, setDashboardStores] = useState(
    initialMockData.dashboardStores
  );
  const [batches, setBatches] = useState(initialMockData.batches);
  const [sellerBatches, setSellerBatches] = useState(
    initialMockData.store_inventory_batches
  );
  const [shipments, setShipments] = useState(initialMockData.shipments);
  const [stockEvents, setStockEvents] = useState(initialMockData.stock_events);
  const [proposal, setProposal] = useState(initialMockData.redistributions[0]);
  const [contextNotes, setContextNotes] = useState(
    initialMockData.store_context_memory
  );
  const [agentLogs, setAgentLogs] = useState(
    initialMockData.agent_actions_log
  );
  const [selectedBuyerBatchId, setSelectedBuyerBatchId] = useState(
    initialMockData.batches[0].id
  );

  const sellerTotalStock = sellerBatches.reduce(
    (sum, b) => sum + b.qty_available,
    0
  );

  // FEFO deduction helper (never below 0)
  const deductSellerFefo = (amount, eventType, note) => {
    if (sellerTotalStock <= 0 || amount <= 0) return 0;
    const actualDeduct = Math.min(amount, sellerTotalStock);
    let remaining = actualDeduct;
    let firstBatchId = '';

    const sorted = [...sellerBatches].sort(
      (a, b) => a.days_remaining - b.days_remaining
    );
    const updated = sorted.map((b) => {
      if (remaining <= 0 || b.qty_available <= 0) return b;
      const take = Math.min(b.qty_available, remaining);
      if (!firstBatchId) firstBatchId = b.batch_id;
      remaining -= take;
      return { ...b, qty_available: b.qty_available - take };
    });

    setSellerBatches(updated);
    setStockEvents((prev) => [
      {
        id: `evt-${Date.now()}`,
        store_id: initialMockData.sellerStore.id,
        event_type: eventType,
        batch_id: firstBatchId,
        qty_delta: -actualDeduct,
        note,
        created_at: formatTimeNow(),
      },
      ...prev,
    ]);
    return actualDeduct;
  };

  const handleRecordOneSale = () => {
    return deductSellerFefo(1, 'sale', 'Catat 1 terjual') > 0;
  };

  const handleReportDamaged = (qty, reason) => {
    const cleanReason = reason.trim() || 'Kemasan rusak';
    const actual = deductSellerFefo(qty, 'damaged', `Rusak: ${cleanReason}`);
    if (actual > 0) {
      setAgentLogs((prev) => [
        {
          id: `act-${Date.now()}`,
          store_id: initialMockData.sellerStore.id,
          store_name: initialMockData.sellerStore.name,
          trigger: 'laporan_rusak',
          message: `Penjual melaporkan ${actual} botol rusak (${cleanReason}). Stok FEFO telah disesuaikan.`,
          status: 'diterima',
          created_at: formatTimeNow(),
        },
        ...prev,
      ]);
    }
    return actual;
  };

  const handleReceiveByQr = (qrCode) => {
    const cleanCode = qrCode.trim();
    const matchedShipment = shipments.find(
      (s) =>
        (s.qr_code === cleanCode || s.batch_id === cleanCode) &&
        s.status === 'dikirim'
    );

    if (!matchedShipment) {
      return {
        ok: false,
        message: `QR "${cleanCode}" tidak ditemukan atau sudah diterima.`,
      };
    }

    setShipments((prev) =>
      prev.map((s) =>
        s.id === matchedShipment.id ? { ...s, status: 'diterima' } : s
      )
    );

    setSellerBatches((prev) => {
      const existing = prev.find(
        (b) => b.batch_id === matchedShipment.batch_id
      );
      if (existing) {
        return prev.map((b) =>
          b.batch_id === matchedShipment.batch_id
            ? { ...b, qty_available: b.qty_available + matchedShipment.qty }
            : b
        );
      }
      return [
        ...prev,
        {
          id: `sib-${Date.now()}`,
          store_id: initialMockData.sellerStore.id,
          batch_id: matchedShipment.batch_id,
          qty_available: matchedShipment.qty,
          days_remaining: matchedShipment.days_remaining,
          expires_label: matchedShipment.expires_label,
        },
      ];
    });

    setStockEvents((prev) => [
      {
        id: `evt-${Date.now()}`,
        store_id: initialMockData.sellerStore.id,
        event_type: 'receive',
        batch_id: matchedShipment.batch_id,
        qty_delta: matchedShipment.qty,
        note: `Terima kiriman QR (${matchedShipment.id})`,
        created_at: formatTimeNow(),
      },
      ...prev,
    ]);

    return {
      ok: true,
      message: `+${matchedShipment.qty} ${APP_CONFIG.unitLabel} (Batch ${matchedShipment.batch_id}) masuk ke stok`,
    };
  };

  const handleSaveReconcile = (draftMap) => {
    let changed = 0;
    const updated = sellerBatches.map((b) => {
      const target =
        draftMap[b.batch_id] !== undefined ? draftMap[b.batch_id] : b.qty_available;
      const diff = target - b.qty_available;
      if (diff !== 0) {
        changed += 1;
        setStockEvents((prev) => [
          {
            id: `evt-${Date.now()}-${b.batch_id}`,
            store_id: initialMockData.sellerStore.id,
            event_type: 'reconcile',
            batch_id: b.batch_id,
            qty_delta: diff,
            note: `Cocokkan stok (${b.qty_available} → ${target})`,
            created_at: formatTimeNow(),
          },
          ...prev,
        ]);
      }
      return { ...b, qty_available: target };
    });
    setSellerBatches(updated);
    return changed;
  };

  const handleReplyAssistant = (replyText) => {
    setStockEvents((prev) => [
      {
        id: `evt-${Date.now()}`,
        store_id: initialMockData.sellerStore.id,
        event_type: 'chat',
        batch_id: '-',
        qty_delta: 0,
        note: `Balas Asisten: "${replyText}"`,
        created_at: formatTimeNow(),
      },
      ...prev,
    ]);
    setContextNotes((prev) => [
      {
        id: `ctx-${Date.now()}`,
        store_id: initialMockData.sellerStore.id,
        store_name: initialMockData.sellerStore.name,
        note: `Balasan penjual: "${replyText}"`,
        confirmed_by_human: false,
      },
      ...prev,
    ]);
    setAgentLogs((prev) => [
      {
        id: `act-${Date.now()}`,
        store_id: initialMockData.sellerStore.id,
        store_name: initialMockData.sellerStore.name,
        trigger: 'balasan_penjual',
        message: `Penjual membalas "${replyText}". Menunggu konfirmasi admin pabrik di Peta & Toko.`,
        status: 'menunggu_konfirmasi',
        created_at: formatTimeNow(),
      },
      ...prev,
    ]);
  };

  const handleApproveProposal = () => {
    if (!proposal) return;
    setProposal((prev) => ({ ...prev, status: 'disetujui' }));
    setDashboardStores((prev) =>
      prev.map((s) => {
        if (s.id === proposal.from_store_id) {
          return {
            ...s,
            stock_qty: Math.max(0, s.stock_qty - proposal.qty),
            status: 'HIJAU_AMAN',
            condition_label: 'Aman',
          };
        }
        if (s.id === proposal.to_store_id) {
          return {
            ...s,
            stock_qty: s.stock_qty + proposal.qty,
            status: 'HIJAU_AMAN',
            condition_label: 'Aman',
          };
        }
        return s;
      })
    );
  };

  const handleRejectProposal = () => {
    if (!proposal) return;
    setProposal((prev) => ({ ...prev, status: 'ditolak' }));
  };

  const handleUpdateProposalQty = (newQty) => {
    setProposal((prev) => (prev ? { ...prev, qty: newQty } : prev));
  };

  const handleCreateBatchAndShipment = (targetStoreId, qty) => {
    const suffix = String(batches.length + 1).padStart(2, '0');
    const batchId = `BCH-2026-${suffix}`;
    const qrCode = `QR-${batchId}-${qty}`;
    const allStores = [initialMockData.sellerStore, ...dashboardStores];
    const targetStore = allStores.find((s) => s.id === targetStoreId);

    const newBatch = {
      id: batchId,
      qr_code: qrCode,
      product_id: 'prd-250',
      produced_at: '2026-12-24',
      produced_label: '24 Des',
      expires_at: '2026-12-31',
      expires_label: '31 Des',
      total_shelf_days: 7,
      days_remaining: 7,
      total_qty: qty,
    };

    const newShipment = {
      id: `SHP-0${90 + shipments.length}`,
      qr_code: qrCode,
      store_id: targetStoreId,
      store_name: targetStore?.name || 'Toko Mitra',
      batch_id: batchId,
      qty,
      days_remaining: 7,
      expires_label: '7 hari lagi',
      status: 'dikirim',
      sent_at: formatTimeNow(),
    };

    setBatches((prev) => [newBatch, ...prev]);
    setShipments((prev) => [newShipment, ...prev]);

    return newShipment;
  };

  const handleConfirmContext = (ctxId) => {
    setContextNotes((prev) =>
      prev.map((c) =>
        c.id === ctxId ? { ...c, confirmed_by_human: true } : c
      )
    );
  };

  const handleInspectBatchInBuyer = (batchId) => {
    setSelectedBuyerBatchId(batchId);
    setRoleView('pembeli');
  };

  const handleSelectBatchByQrOrId = (code) => {
    const clean = code.trim();
    const found = batches.find(
      (b) => b.qr_code === clean || b.id === clean
    );
    if (found) {
      setSelectedBuyerBatchId(found.id);
    }
  };

  const pendingSellerShipments = shipments.filter(
    (s) => s.store_id === initialMockData.sellerStore.id && s.status === 'dikirim'
  );

  const nearbyStoresForBuyer = dashboardStores.filter(
    (s) => s.distance_km !== undefined
  );

  const roleLabels = {
    pabrik: 'Dashboard Pabrik',
    penjual: 'Aplikasi Penjual',
    pembeli: 'Cek QR Pembeli',
  };

  return (
    <>
      {/* Unified App Navigation Bar */}
      <div className="portal-bar">
        <div className="portal-brand">
          <span className="portal-brand-icon">
            <Milk size={16} />
          </span>
          <span>{APP_CONFIG.appName}</span>
        </div>

        {/* Desktop Portal Tabs */}
        <div className="portal-tabs" role="tablist" aria-label="Pilih halaman">
          <button
            type="button"
            role="tab"
            aria-selected={roleView === 'pabrik'}
            className={`portal-tab ${roleView === 'pabrik' ? 'active' : ''}`}
            onClick={() => setRoleView('pabrik')}
          >
            Dashboard Pabrik
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={roleView === 'penjual'}
            className={`portal-tab ${roleView === 'penjual' ? 'active' : ''}`}
            onClick={() => setRoleView('penjual')}
          >
            Aplikasi Penjual
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={roleView === 'pembeli'}
            className={`portal-tab ${roleView === 'pembeli' ? 'active' : ''}`}
            onClick={() => setRoleView('pembeli')}
          >
            Cek QR Pembeli
          </button>
        </div>

        <div className="portal-right-actions">
          <button
            type="button"
            className="portal-guide-btn"
            onClick={() => setShowGuide(true)}
          >
            <HelpCircle size={15} />
            <span>Panduan Testing</span>
          </button>

          {/* Mobile Hamburger Menu Button */}
          <button
            type="button"
            className="portal-mobile-menu-btn"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Menu halaman"
          >
            <span>{roleLabels[roleView]}</span>
            {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </div>

      {/* Mobile Slide-down Portal Menu */}
      {mobileMenuOpen && (
        <div className="portal-mobile-drawer">
          {Object.entries(roleLabels).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`portal-mobile-drawer-item ${
                roleView === key ? 'active' : ''
              }`}
              onClick={() => {
                setRoleView(key);
                setMobileMenuOpen(false);
              }}
            >
              <span>{label}</span>
              {roleView === key && <span>✓</span>}
            </button>
          ))}
        </div>
      )}

      {roleView === 'pabrik' && (
        <FactoryDashboard
          dateLabel={initialMockData.dashboardDateLabel}
          stores={dashboardStores}
          sellerStore={initialMockData.sellerStore}
          sellerTotalStock={sellerTotalStock}
          proposal={proposal}
          batches={batches}
          shipments={shipments}
          contextNotes={contextNotes}
          agentLogs={agentLogs}
          onApproveProposal={handleApproveProposal}
          onRejectProposal={handleRejectProposal}
          onUpdateProposalQty={handleUpdateProposalQty}
          onCreateBatchAndShipment={handleCreateBatchAndShipment}
          onConfirmContext={handleConfirmContext}
          onInspectBatchInBuyer={handleInspectBatchInBuyer}
        />
      )}

      {roleView === 'penjual' && (
        <SellerView
          dateLabel={initialMockData.currentDateLabel}
          store={initialMockData.sellerStore}
          batches={sellerBatches}
          pendingShipments={pendingSellerShipments}
          events={stockEvents}
          assistantPrompt={initialMockData.agent_actions_log[0]}
          onRecordOneSale={handleRecordOneSale}
          onReceiveByQr={handleReceiveByQr}
          onReportDamaged={handleReportDamaged}
          onSaveReconcile={handleSaveReconcile}
          onReplyAssistant={handleReplyAssistant}
        />
      )}

      {roleView === 'pembeli' && (
        <BuyerQrView
          batches={batches}
          selectedBatchId={selectedBuyerBatchId}
          nearbyStores={nearbyStoresForBuyer}
          safetyNote={
            initialMockData.buyerQrData?.safety_note ||
            'Simpan di kulkas. Jika kemasan menggembung atau bocor, jangan diminum.'
          }
          onSelectBatchByQrOrId={handleSelectBatchByQrOrId}
        />
      )}

      {/* Interactive Testing Guide Modal */}
      {showGuide && (
        <div className="modal-backdrop" onClick={() => setShowGuide(false)}>
          <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3 className="modal-title">Alur Testing Aplikasi</h3>
                <p className="modal-sub">
                  Ikuti 5 langkah ini untuk menguji seluruh alur dari Pabrik
                  sampai Pembeli.
                </p>
              </div>
              <button
                type="button"
                className="icon-close-btn"
                onClick={() => setShowGuide(false)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="guide-step-card">
              <span className="guide-step-num">1</span>
              <div>
                <p className="guide-step-title">
                  Pabrik: Setujui Usulan Transfer
                </p>
                <p className="guide-step-desc">
                  Di <strong>Dashboard Pabrik → Ringkasan</strong>, klik{' '}
                  <strong>Setujui</strong> pada kartu usulan pemindahan Toko A
                  ke Toko B, lalu lihat stok keduanya langsung berubah.
                </p>
              </div>
            </div>

            <div className="guide-step-card">
              <span className="guide-step-num">2</span>
              <div>
                <p className="guide-step-title">
                  Pabrik: Buat Batch & QR Baru
                </p>
                <p className="guide-step-desc">
                  Masuk ke menu <strong>Batch & QR</strong>, pilih tujuan{' '}
                  <strong>Warung Bu Sari</strong>, isi jumlah, lalu klik{' '}
                  <strong>Buat Batch & Generate QR</strong>.
                </p>
              </div>
            </div>

            <div className="guide-step-card">
              <span className="guide-step-num">3</span>
              <div>
                <p className="guide-step-title">
                  Penjual: Terima Barang via Scan QR
                </p>
                <p className="guide-step-desc">
                  Pindah ke <strong>Aplikasi Penjual</strong>, klik{' '}
                  <strong>Terima barang</strong> (atau banner kiriman biru),
                  lalu pilih/scan QR yang baru dibuat. Stok Warung Bu Sari akan
                  langsung bertambah.
                </p>
              </div>
            </div>

            <div className="guide-step-card">
              <span className="guide-step-num">4</span>
              <div>
                <p className="guide-step-title">
                  Penjual: Catat Penjualan FEFO & Balas Asisten
                </p>
                <p className="guide-step-desc">
                  Tekan <strong>Catat 1 terjual</strong> (batch kedaluwarsa
                  terdekat berkurang dulu), coba <strong>Lapor rusak</strong>,
                  atau balas kartu <strong>Asisten</strong>.
                </p>
              </div>
            </div>

            <div className="guide-step-card">
              <span className="guide-step-num">5</span>
              <div>
                <p className="guide-step-title">
                  Pembeli: Cek Kesegaran Kemasan
                </p>
                <p className="guide-step-desc">
                  Pindah ke <strong>Cek QR Pembeli</strong>, lalu klik{' '}
                  <strong>Scan QR Lain</strong> untuk mengecek tanggal produksi,
                  sisa umur, dan toko terdekat.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
