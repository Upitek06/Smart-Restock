import { useEffect, useRef, useState } from 'react';
import { Camera, QrCode, X } from 'lucide-react';

/**
 * Working QR scanner modal:
 * - Attempts live camera + BarcodeDetector when supported
 * - Always provides manual QR code input & quick-pick active QR codes
 */
export default function QrScannerModal({
  title = 'Scan QR',
  subtitle = 'Arahkan kamera ke kode QR pada kemasan atau surat jalan.',
  quickOptions = [],
  onDetected,
  onClose,
}) {
  const videoRef = useRef(null);
  const [cameraStatus, setCameraStatus] = useState('starting'); // 'starting' | 'active' | 'unavailable'
  const [manualCode, setManualCode] = useState('');

  useEffect(() => {
    let stream = null;
    let rafId = null;
    let active = true;

    async function startCamera() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        if (active) setCameraStatus('unavailable');
        return;
      }

      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraStatus('active');

        if ('BarcodeDetector' in window) {
          const detector = new window.BarcodeDetector({
            formats: ['qr_code'],
          });
          const scanFrame = async () => {
            if (!active || !videoRef.current) return;
            try {
              const barcodes = await detector.detect(videoRef.current);
              if (barcodes.length > 0 && barcodes[0].rawValue) {
                onDetected(barcodes[0].rawValue);
                return;
              }
            } catch {
              // ignore frame errors
            }
            rafId = requestAnimationFrame(scanFrame);
          };
          rafId = requestAnimationFrame(scanFrame);
        }
      } catch {
        if (active) setCameraStatus('unavailable');
      }
    }

    startCamera();

    return () => {
      active = false;
      if (rafId) cancelAnimationFrame(rafId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [onDetected]);

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    onDetected(manualCode.trim());
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 className="modal-title">{title}</h3>
            <p className="modal-sub">{subtitle}</p>
          </div>
          <button
            type="button"
            className="icon-close-btn"
            onClick={onClose}
            aria-label="Tutup scanner"
          >
            <X size={16} />
          </button>
        </div>

        {/* Camera Viewfinder */}
        <div className="scanner-box">
          {cameraStatus === 'active' ? (
            <>
              <video
                ref={videoRef}
                className="scanner-video"
                playsInline
                muted
              />
              <div className="scanner-reticle">
                <div className="scanner-laser" />
              </div>
            </>
          ) : (
            <div className="scanner-fallback">
              <Camera size={28} strokeWidth={1.6} />
              <span>
                {cameraStatus === 'starting'
                  ? 'Membuka kamera...'
                  : 'Kamera tidak tersedia di perangkat ini. Masukkan atau pilih kode QR di bawah.'}
              </span>
            </div>
          )}
        </div>

        {/* Manual QR Input */}
        <form onSubmit={handleManualSubmit} className="scanner-manual-form">
          <input
            type="text"
            className="form-input"
            placeholder="Ketik kode QR, mis. QR-PABRIK-B2412C-10"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
          />
          <button type="submit" className="btn-primary-sm">
            Proses
          </button>
        </form>

        {/* Quick-pick active QR codes */}
        {quickOptions.length > 0 && (
          <div className="scanner-quick-list">
            <p className="scanner-quick-label">QR aktif yang siap dipindai:</p>
            {quickOptions.map((opt) => (
              <button
                key={opt.code}
                type="button"
                className="scanner-quick-item"
                onClick={() => onDetected(opt.code)}
              >
                <QrCode size={16} />
                <div style={{ textAlign: 'left', flex: 1 }}>
                  <div className="scanner-quick-code">{opt.code}</div>
                  <div className="scanner-quick-desc">{opt.label}</div>
                </div>
                <span className="scanner-quick-action">Scan →</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
