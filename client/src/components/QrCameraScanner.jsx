import { useEffect, useRef, useState } from 'react';
import './QrCameraScanner.css';
import './QrCameraLayout.css';

export default function QrCameraScanner({ onDetected, hint = 'Arahkan kode QR ke dalam bingkai', className = '' }) {
  const videoRef = useRef(null);
  const callbackRef = useRef(onDetected);
  const streamRef = useRef(null);
  const [status, setStatus] = useState('starting');
  const [message, setMessage] = useState('Mengaktifkan kamera…');
  const [torch, setTorch] = useState(false);

  useEffect(() => { callbackRef.current = onDetected; }, [onDetected]);

  useEffect(() => {
    let cancelled = false;
    let timer;
    let detector;

    async function startCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('error');
        setMessage('Browser ini tidak menyediakan akses kamera. Masukkan kode QR secara manual.');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        if (cancelled) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }
        streamRef.current = stream;
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        await video.play();
        if (cancelled) return;
        setStatus('ready');
        setMessage(window.BarcodeDetector ? hint : 'Kamera aktif. Masukkan kode QR secara manual jika pemindaian otomatis tidak tersedia.');

        if (window.BarcodeDetector) {
          try {
            detector = new window.BarcodeDetector({ formats: ['qr_code'] });
            const detect = async () => {
              if (cancelled || !videoRef.current || videoRef.current.readyState < 2) return;
              try {
                const codes = await detector.detect(videoRef.current);
                if (codes.length && !cancelled) {
                  const value = codes[0].rawValue;
                  setStatus('detected');
                  setMessage('Kode QR berhasil dibaca.');
                  streamRef.current?.getTracks().forEach(track => track.stop());
                  callbackRef.current?.(value);
                  return;
                }
              } catch { /* Keep scanning while the camera settles. */ }
              if (!cancelled) timer = window.setTimeout(detect, 250);
            };
            timer = window.setTimeout(detect, 350);
          } catch {
            setMessage('Kamera aktif. Pemindaian otomatis tidak tersedia di browser ini.');
          }
        }
      } catch (error) {
        if (cancelled) return;
        setStatus('error');
        setMessage(error?.name === 'NotAllowedError'
          ? 'Izin kamera ditolak. Izinkan akses kamera dari pengaturan browser.'
          : error?.name === 'NotFoundError'
            ? 'Kamera tidak ditemukan di perangkat ini.'
            : 'Kamera tidak dapat dibuka. Coba gunakan kode manual.');
      }
    }

    startCamera();
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      streamRef.current?.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    };
  }, [hint]);

  async function toggleTorch() {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    try {
      const next = !torch;
      await track.applyConstraints({ advanced: [{ torch: next }] });
      setTorch(next);
    } catch {
      setMessage('Lampu kilat tidak didukung kamera ini.');
    }
  }

  return <div className={`qr-camera-layer ${className}`}>
    <video ref={videoRef} className="qr-camera-video" autoPlay playsInline muted aria-label="Tampilan kamera untuk memindai kode QR"/>
    <div className={`qr-camera-status ${status}`} role="status">{message}</div>
    <button className={`qr-torch-button ${torch ? 'active' : ''}`} type="button" onClick={toggleTorch} aria-label={torch ? 'Matikan lampu kilat' : 'Nyalakan lampu kilat'}>⚡</button>
  </div>;
}
