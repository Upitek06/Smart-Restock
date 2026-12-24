import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

/**
 * Renders a real, scannable QR code as an inline SVG.
 */
export default function QrCodeSvg({ value, size = 160 }) {
  const [svgMarkup, setSvgMarkup] = useState('');

  useEffect(() => {
    let cancelled = false;
    if (!value) return;
    QRCode.toString(value, {
      type: 'svg',
      width: size,
      margin: 1,
      color: {
        dark: '#141414',
        light: '#ffffff',
      },
    })
      .then((svg) => {
        if (!cancelled) setSvgMarkup(svg);
      })
      .catch(() => {
        if (!cancelled) setSvgMarkup('');
      });

    return () => {
      cancelled = true;
    };
  }, [value, size]);

  if (!svgMarkup) {
    return (
      <div
        className="skeleton"
        style={{ width: size, height: size, borderRadius: 12 }}
      />
    );
  }

  return (
    <div
      style={{
        width: size,
        height: size,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#ffffff',
        padding: 8,
        borderRadius: 12,
        border: '1px solid var(--border-subtle)',
      }}
      dangerouslySetInnerHTML={{ __html: svgMarkup }}
      aria-label={`QR Code untuk ${value}`}
    />
  );
}
