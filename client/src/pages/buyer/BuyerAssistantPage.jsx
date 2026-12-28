import { useEffect, useState } from 'react';
import { get, post } from '../../api.js';
import { BuyerIcon } from './BuyerUi.jsx';
import '../../assets/css/BuyerPages.css';

const quickReplies = ['Warung tutup', 'Stok habis', 'Lupa memindai'];

export default function BuyerAssistantPage({ onNavigate }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    get('/buyer/messages').then(({ messages: saved }) => setMessages(saved)).catch(requestError => setError(requestError.message || 'Pesan gagal dimuat.'));
  }, []);
  async function sendMessage(text) {
    const value = text.trim();
    if (!value || busy) return;
    setBusy(true); setError('');
    try {
      const saved = await post('/buyer/messages', { message: value });
      setMessages(current => [...current, saved]);
      setDraft('');
    } catch (requestError) { setError(requestError.message || 'Pesan gagal dikirim.'); }
    finally { setBusy(false); }
  }

  return <main className="buyer-page buyer-chat-page">
    <header className="buyer-chat-header"><span className="assistant-avatar"><BuyerIcon name="assistant" size={15}/><i/></span><div><h1>Pesan dari pabrik</h1><small>Riwayat tersimpan</small></div><button onClick={() => onNavigate('/buyer')}><BuyerIcon name="back" size={11}/> Kembali</button></header>
    <div className="chat-day-separator"><span>Percakapan</span></div>
    <section className="chat-thread" aria-live="polite">
      {messages.map(item=><div key={item.id}><div className="user-message">{item.message}</div><article className="assistant-message follow-up"><b><BuyerIcon name="spark" size={10}/> Asisten JalurStok</b><p>{item.reply}</p><small>{new Date(item.created_at).toLocaleString('id-ID')}</small></article></div>)}
      {!messages.length&&<article className="assistant-message"><b><BuyerIcon name="spark" size={10}/> Asisten JalurStok</b><p>Silakan tulis pertanyaan atau laporan tentang stok dan toko.</p></article>}
    </section>
    <div className="quick-replies"><span>Pilih balasan cepat</span><div>{quickReplies.map(reply => <button key={reply} disabled={busy} onClick={() => sendMessage(reply)}>{reply}</button>)}</div></div>
    {error&&<p role="alert">{error}</p>}
    <form className="buyer-chat-composer" onSubmit={event => { event.preventDefault(); sendMessage(draft); }}><input aria-label="Tulis pesan" placeholder="Tulis pesan" value={draft} onChange={event => setDraft(event.target.value)}/><button type="submit" disabled={!draft.trim()||busy}>{busy?'Mengirim…':'Kirim'} <BuyerIcon name="send" size={10}/></button></form>
  </main>;
}
