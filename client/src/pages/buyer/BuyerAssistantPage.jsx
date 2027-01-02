import { useState } from 'react';
import { BuyerIcon } from './BuyerUi.jsx';
import '../../assets/css/BuyerPages.css';

const quickReplies = ['Warung tutup', 'Stok habis', 'Lupa mencatat'];
const responseFor = message => {
  const normalized = message.toLowerCase();
  if (normalized.includes('tutup')) return 'Informasi jam buka belum dapat dikirim dari halaman ini. Gunakan menu Warung Segar untuk melihat status yang tersedia.';
  if (normalized.includes('habis')) return 'Saya belum dapat mengubah stok toko. Coba pindai QR produk atau hubungi warung secara langsung.';
  if (normalized.includes('lupa')) return 'Riwayat botol yang sudah dipindai tersimpan di menu Kulkas & Riwayat.';
  if (normalized.includes('qr') || normalized.includes('pindai')) return 'Buka menu Pindai QR, arahkan kamera ke kode botol, lalu tambahkan hasil verifikasi ke kulkas.';
  return 'Saya bisa membantu soal pindai QR, kulkas, dan warung sekitar. Pesan ini hanya diproses di halaman bantuan dan tidak dikirim ke pabrik.';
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
    <header className="buyer-chat-header"><span className="assistant-avatar"><BuyerIcon name="assistant" size={15}/><i/></span><div><h1>Panduan Pembeli</h1><small>Bantuan singkat di halaman ini</small></div><button onClick={() => onNavigate('/buyer')}><BuyerIcon name="back" size={11}/> Kembali</button></header>
    <div className="chat-day-separator"><span>Hari ini</span></div>
    <section className="chat-thread" aria-live="polite">
      <article className="assistant-message"><b><BuyerIcon name="spark" size={10}/> Panduan SegarTrack</b><p>Tanyakan tentang pemindaian QR, penyimpanan botol, atau warung sekitar.</p><small>Jawaban tidak mengubah data akun atau stok.</small></article>
      {messages.map(message => message.author === 'user' ? <div className="user-message" key={message.id}>{message.text}</div> : <article className="assistant-message follow-up" key={message.id}><b><BuyerIcon name="spark" size={10}/> Panduan SegarTrack</b><p>{message.text}</p><small>Jawaban panduan</small></article>)}
    </section>
    <div className="quick-replies"><span>Pilih balasan cepat</span><div>{quickReplies.map(reply => <button key={reply} onClick={() => sendMessage(reply)}>{reply}</button>)}</div></div>
    <form className="buyer-chat-composer" onSubmit={event => { event.preventDefault(); sendMessage(draft); }}><input aria-label="Tulis pertanyaan" placeholder="Tulis pertanyaan" value={draft} onChange={event => setDraft(event.target.value)}/><button type="submit" disabled={!draft.trim()}>Tanya <BuyerIcon name="send" size={10}/></button></form>
  </main>;
}
