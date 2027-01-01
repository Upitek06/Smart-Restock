export default function SellerAuthIllustration({ mode = 'login' }) {
  return <svg className={`seller-auth-illustration seller-auth-illustration-${mode}`} viewBox="0 0 220 150" role="img" aria-label={mode === 'forgot' ? 'Ilustrasi pemilik warung sedang mengingat akun' : 'Ilustrasi pemilik warung mengelola toko'}>
    <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {/* Rak kiri dan kucing */}
      <path d="M31 77h42v39H31zM31 95h42M52 77v39"/>
      <path d="M36 83h11v10H36zM57 83h11v10H57zM36 100h11v11H36z"/>
      <path d="M55 77v-6c0-4 3-7 8-7 4 0 7 3 7 7v6"/>
      <path d="m56 68 1-5 4 3 4-3 1 5"/>
      <path d="M62 72c1 1 2 1 3 0"/>

      {/* Tanaman kanan */}
      <path d="M166 101h25l-3 15h-19zM163 101h31"/>
      <path d="M178 101V83"/>
      <path d="M178 94c-7-1-12-5-13-12 7 0 12 5 13 12ZM178 90c1-7 5-11 12-12 0 7-5 11-12 12Z"/>

      {/* Meja */}
      <path d="M24 116h172M40 116v11m140-11v11"/>

      {/* Badan dan baju pemilik warung */}
      <path d="M106 67v8m16-8v8"/>
      <path d="M97 84c4-5 10-8 17-8s13 3 17 8l4 32H93z"/>
      <path d="M108 76l6 6 6-6"/>
      <path d="M114 82v34"/>

      {/* Lengan kiri melambai */}
      <path d="M98 86c-7-2-13-7-17-13-3-4-4-10-1-15"/>
      <path d="M80 61c-3-5-2-10 2-13 4-2 8 0 9 4 1 4-1 8-5 10"/>
      <path d="M78 56l-3-6m7 5-1-8m6 6 2-7m3 7 4-4"/>

      {/* Lengan kanan bertumpu di meja */}
      <path d="M131 86c6 4 11 10 15 17 2 3 4 6 7 8"/>
      <path d="M145 109c4-1 8 1 11 4l-4 3"/>

      {/* Kepala dan rambut */}
      <path d="M101 53c0-11 6-19 16-19 10 0 17 8 17 19"/>
      <path d="M101 53c-2 8-1 16 2 24m31-24c2 8 1 16-2 24"/>
      <ellipse cx="117" cy="56" rx="11" ry="14"/>
      <path d="M106 49c5-2 9-5 12-10 3 5 8 8 15 9"/>
      <path d="M113 56h.5m7 0h.5m-6 6c2 1 4 1 6 0"/>

      {/* Kerah */}
      <path d="M108 70c2 3 4 5 6 6 2-1 4-3 6-6"/>
    </g>

    {mode === 'register' && <g fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M160 70h22v20h-22zM165 70v-5h12v5M168 77h6m-6 5h6"/></g>}
    {mode === 'forgot' && <g className="seller-auth-question" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M158 50c0-5 4-8 9-8 5 0 8 3 8 7 0 4-3 6-6 8-3 2-4 4-4 7"/><circle cx="165" cy="70" r="1.5" fill="currentColor"/><path d="M182 53l4-3m-2 12 5 1"/></g>}
  </svg>;
}
