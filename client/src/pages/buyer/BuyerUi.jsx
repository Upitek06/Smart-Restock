const icons = {
  spark: <><path d="m12 3 1.8 5.7L20 11l-6.2 2.2L12 19l-1.8-5.8L4 11l6.2-2.3L12 3Z"/><path d="m19 15 .7 2.2L22 18l-2.3.8L19 21l-.7-2.2L16 18l2.3-.8L19 15Z"/></>,
  milk: <><path d="M7 3h10l1 4 2 2v12H4V9l2-2 1-4Z"/><path d="M7 3v4h10V3M4 9h16"/><path d="M9 13h6"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  factory: <><path d="M3 21V8l6 3V8l6 3V5h6v16H3Z"/><path d="M7 15h2m3 0h2m3 0h2"/></>,
  store: <><path d="M3 10V5h18v5M4 10v10h16V10"/><path d="M2 10a3 3 0 0 0 5 2 3 3 0 0 0 5 0 3 3 0 0 0 5 0 3 3 0 0 0 5-2"/></>,
  pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
  chevron: <path d="m9 18 6-6-6-6"/>,
  snow: <><path d="M12 2v20M4 7l16 10M4 17 20 7"/><path d="m12 2-2 3m2-3 2 3m-2 17-2-3m2 3 2-3M4 7l4 .2M4 7l1 3m15-3-4 .2m4-.2-1 3M4 17l4-.2M4 17l1-3m15 3-4-.2m4 .2-1-3"/></>,
  chat: <><path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8.8 8.8 0 0 1-3.6-.8L4 20l1.2-3.6A7.2 7.2 0 0 1 4 12a7.5 7.5 0 0 1 8-7.5 7.5 7.5 0 0 1 8 7Z"/><path d="M8 12h.01M12 12h.01M16 12h.01"/></>,
  back: <><path d="M19 12H5m7 7-7-7 7-7"/></>,
  send: <><path d="m22 2-7 20-4-9-9-4 20-7Z"/><path d="M22 2 11 13"/></>,
  assistant: <><path d="M12 3a7 7 0 0 0-7 7v5a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-5a7 7 0 0 0-7-7Z"/><path d="M9 11h.01M15 11h.01M9 15h6M12 3V1"/></>,
  person: <><circle cx="12" cy="8" r="3"/><path d="M5 20a7 7 0 0 1 14 0"/></>,
  shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></>,
  leaf: <><path d="M20.5 3.5C12 3 5 6 4 12c-.5 3 1.7 5 4.5 4.5 5-.8 9-6.5 12-13Z"/><path d="M3 21c3-6 6-9 12-12"/></>,
  check: <path d="m5 12 4 4L19 6"/>,
  lock: <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3"/></>,
};

export function BuyerIcon({ name, size = 14, ...props }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" {...props}>{icons[name]}</svg>;
}
