import { useState } from 'react';
import { MapPin, QrCode, ShieldCheck, Snowflake } from 'lucide-react';
import { APP_CONFIG } from '../config';
import QrScannerModal from './QrScannerModal';
import './BuyerQrView.css';

export default function BuyerQrView({
  batches,
  selectedBatchId,
  nearbyStores,
  safetyNote,
  onSelectBatchByQrOrId,
}) {
  const [showScanner, setShowScanner] = useState(false);

  const activeBatch =
    batches.find((b) => b.id === selectedBatchId) || batches[0];

  const totalDays = activeBatch.total_shelf_days || 7;
  const remainingDays = Math.max(0, Math.min(totalDays, activeBatch.days_remaining));
  const elapsedDays = totalDays - remainingDays;
  const isNearExpiry =
    remainingDays > 0 && remainingDays <= APP_CONFIG.nearExpiryDays;
  const isExpired = remainingDays === 0;

  const scannerQuickOptions = batches.map((b) => ({
    code: b.qr_code,
    label: `Batch ${b.id} · ${b.days_remaining} hari lagi (Exp ${b.expires_label})`,
  }));

  const handleQrDetected = (code) => {
    onSelectBatchByQrOrId(code);
    setShowScanner(false);
  };

  return (
    <div className="buyer-shell">
      {/* Header */}
      <header className="buyer-header">
        <h1 className="buyer-brand">{APP_CONFIG.appName}</h1>
        <button
          type="button"
          className="buyer-scan-btn"
          onClick={() => setShowScanner(true)}
        >
          <QrCode size={15} />
          <span>Scan QR Lain</span>
        </button>
      </header>

      {/* Hero Freshness Card */}
      <div className="buyer-hero-card">
        <div className="buyer-verified-row">
          <p className="buyer-product-label">{APP_CONFIG.productName}</p>
          <span className="status-pill safe">
            <ShieldCheck size={13} /> Terverifikasi
          </span>
        </div>

        <h2 className="buyer-headline">
          {isExpired ? 'Sudah kedaluwarsa,' : 'Masih segar,'}
          <span
            className={`buyer-headline-days ${
              isExpired ? 'expired' : isNearExpiry ? 'near' : ''
            }`}
          >
            {isExpired ? 'jangan diminum' : `${remainingDays} hari lagi`}
          </span>
        </h2>

        {/* 7-day Discrete Segment Bar */}
        <div className="buyer-day-segments" aria-hidden="true">
          {Array.from({ length: totalDays }).map((_, idx) => {
            const isRemainingSegment = idx >= elapsedDays;
            const activeClass = isRemainingSegment
              ? isNearExpiry
                ? 'active-near'
                : 'active-fresh'
              : '';
            return (
              <div key={idx} className={`buyer-day-segment ${activeClass}`} />
            );
          })}
        </div>

        <div className="buyer-dates-row">
          <span>Dibuat {activeBatch.produced_label}</span>
          <span>Kedaluwarsa {activeBatch.expires_label}</span>
        </div>
      </div>

      {/* Batch & Factory Details */}
      <div className="buyer-info-list">
        <div className="buyer-info-row">
          <span className="buyer-info-key">Pabrik</span>
          <span className="buyer-info-val">{APP_CONFIG.factoryName}</span>
        </div>
        <div className="buyer-info-row">
          <span className="buyer-info-key">Kode batch</span>
          <span className="buyer-info-val">{activeBatch.id}</span>
        </div>
      </div>

      {/* Nearby Stores */}
      <div style={{ marginBottom: 24 }}>
        <h3 className="buyer-nearby-title">Tersedia di dekat sini</h3>
        {nearbyStores.map((st) => (
          <div key={st.id} className="buyer-store-row">
            <span className="buyer-store-name">
              <MapPin size={15} color="#64748b" />
              {st.name}
            </span>
            <span className="buyer-store-dist">
              {String(st.distance_km).replace('.', ',')} km
            </span>
          </div>
        ))}
      </div>

      {/* Safety Note */}
      <div className="buyer-safety-box">
        <Snowflake size={18} color="#0284c7" style={{ flexShrink: 0, marginTop: 2 }} />
        <span>{safetyNote}</span>
      </div>

      {showScanner && (
        <QrScannerModal
          title="Cek QR Kemasan"
          subtitle="Pindai QR pada botol susu untuk melihat asal batch dan masa simpan."
          quickOptions={scannerQuickOptions}
          onDetected={handleQrDetected}
          onClose={() => setShowScanner(false)}
        />
      )}
    </div>
  );
}
