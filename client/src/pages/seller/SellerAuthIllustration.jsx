export default function SellerAuthIllustration({ mode }) {
  return <svg className={`seller-auth-illustration seller-auth-illustration-${mode}`} viewBox="0 0 180 132" role="img" aria-label={mode === 'forgot' ? 'Ilustrasi pemilik warung sedang mengingat akun' : 'Ilustrasi pemilik warung mengelola toko'}>
    <g fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 112h150M25 106h130M32 108v10m112-10v10"/>
      <path d="M23 45h28l-5 18H28zM26 45l4-10h15l5 10M33 45v18m9-18v18"/>
      <path d="M130 51h25v55h-25zM136 45h13v6h-13zM136 60h13m-13 7h13m-13 7h9"/>
      <path d="M24 95c2-8 7-14 14-14s12 6 14 14m-28 0h28"/>
      <path d="M37 81v-6m-5-1c1-6 3-9 7-9s6 3 7 9"/>
      <path d="M63 110c2-14 7-25 13-31l14-4 15 5c6 8 10 18 12 30"/>
      <path d="M76 79c1 11 3 20 3 31m24-29c-1 8-1 18 0 29m-25-23 13 5 12-5"/>
      <path d="M76 80c-6 7-9 14-12 22m42-19c7 4 11 8 14 15"/>
      <path d="M78 52c0-10 6-17 15-17s15 7 15 17v7c0 9-7 16-15 16s-15-7-15-16z"/>
      <path d="M77 53c-1-14 7-22 18-22 10 0 17 7 16 17-4-2-7-5-9-9-6 6-13 9-24 9m10 12h1m10 0h1m-8 7c2 1 4 1 6 0"/>
      <path d="M82 76v7l11 8 12-8v-7"/>
      <path d="M92 91v19"/>
      <path d="M118 96c6 0 10 3 13 9m-13-12 5 3"/>
      <path d="M141 85c3 0 6 3 6 6s-3 6-6 6m0-17v-2"/>
    </g>
    {mode === 'register' && <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M116 85l8-8 15 15-8 8z"/><path d="m124 84 7 7m-10-3 7 7"/></g>}
    {mode === 'forgot' && <g className="seller-auth-question" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M127 27c0-5 4-8 9-8 5 0 8 3 8 7 0 4-3 6-6 8-3 2-4 4-4 7"/><circle cx="134" cy="47" r="1.5" fill="currentColor"/><path d="M151 30l4-3m-2 12 5 1"/></g>}
  </svg>;
}
