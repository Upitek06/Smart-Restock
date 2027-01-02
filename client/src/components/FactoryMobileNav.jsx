const items = [
  { label: 'Ringkas', path: '/factory', icon: 'grid' },
  { label: 'Peta', path: '/factory/map', icon: 'map' },
  { label: 'Batch', path: '/factory/batches', icon: 'qr' },
  { label: 'Jadwal', path: '/factory/schedule', icon: 'truck' },
  { label: 'Riwayat', path: '/factory/history', icon: 'history' },
  { label: 'Feedback', path: '/factory/feedback', icon: 'star' },
];

const paths = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
  map: <><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Z"/><path d="M9 3v15m6-12v15"/></>,
  qr: <><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM19 14h2v2h-2zM19 19h2v2h-2zM17 19v2"/></>,
  truck: <><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z"/><circle cx="7.5" cy="18" r="1.5"/><circle cx="17.5" cy="18" r="1.5"/></>,
  history: <><path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5m4-1v5l3 2"/></>,
  star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/>,
};

function Icon({ name }) {
  return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

export default function FactoryMobileNav({ path, onNavigate, activePath = path }) {
  return <nav className="factory-mobile-nav" aria-label="Navigasi pabrik">
    {items.map((item) => <button key={item.path} type="button" className={activePath === item.path ? 'active' : ''} aria-current={activePath === item.path ? 'page' : undefined} onClick={() => onNavigate(item.path)}>
      <Icon name={item.icon}/><span>{item.label}</span>
    </button>)}
  </nav>;
}
