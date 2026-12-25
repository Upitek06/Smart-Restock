import { useState } from 'react';
import { BuyerIcon } from './BuyerUi.jsx';
import '../../assets/css/BuyerPages.css';

const quickReplies = ['Warung tutup', 'Stok habis', 'Lupa mencatat'];
const responseFor = message => {
  const normalized = message.toLowerCase();
  if (normalized.includes('tutup')) return 'Terima kasih sudah memberi tahu. Kami tandai warung tutup sementara dan sesuaikan pengingat restok.';
  if (normalized.includes('habis')) return 'Siap, stok akan kami perbarui. Kamu bisa membuat pesanan restok lewat supplier kapan saja.';
  if (normalized.includes('lupa')) return 'Tidak apa-apa, Bu Sari. Silakan catat penjualan terakhir sekarang agar stok tercatat kembali.';
  return 'Terima kasih, Bu Sari. Pesanmu sudah diteruskan ke asisten pabrik untuk ditindaklanjuti.';
};

export default function BuyerAssistantPage({ onNavigate }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  function sendMessage(text) {
    const value = text.trim();
    if (!value) return;
    setMessages(current => [...current, { id: `${Date.now()}-user`, author: 'user', text: value }, { id: `${Date.now()}-assistant`, author: 'assistant', text: responseFor(value) }]);
    setDraft('');
  }

  return <main className="buyer-page buyer-chat-page">
    <header className="buyer-chat-header"><span className="assistant-avatar"><BuyerIcon name="assistant" size={15}/><i/></span><div><h1>Pesan dari pabrik</h1><small>Asisten otomatis aktif</small></div><button onClick={() => onNavigate('/buyer')}><BuyerIcon name="back" size={11}/> Kembali</button></header>
    <div className="chat-day-separator"><span>Hari ini</span></div>
    <section className="chat-thread" aria-live="polite">
      <article className="assistant-message"><b><BuyerIcon name="spark" size={10}/> Asisten Pabrik</b><p>Bu Sari, penjualan belum tercatat sejak Rabu. Apakah warung tutup atau ada kendala?</p><small>Dibuat otomatis oleh asisten, 06:30</small></article>
      {messages.map(message => message.author === 'user' ? <div className="user-message" key={message.id}>{message.text}</div> : <article className="assistant-message follow-up" key={message.id}><b><BuyerIcon name="spark" size={10}/> Asisten Pabrik</b><p>{message.text}</p><small>Baru saja</small></article>)}
    </section>
    <div className="quick-replies"><span>Pilih balasan cepat</span><div>{quickReplies.map(reply => <button key={reply} onClick={() => sendMessage(reply)}>{reply}</button>)}</div></div>
    <form className="buyer-chat-composer" onSubmit={event => { event.preventDefault(); sendMessage(draft); }}><input aria-label="Tulis balasan" placeholder="Tulis balasan biasa saja" value={draft} onChange={event => setDraft(event.target.value)}/><button type="submit" disabled={!draft.trim()}>Kirim <BuyerIcon name="send" size={10}/></button></form>
  </main>;
}
