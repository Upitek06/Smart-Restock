import { useEffect, useState } from 'react';
import { patch } from '../../api.js';
import BuyerAccountShell from './BuyerAccountShell.jsx';
import '../../assets/css/BuyerApp.css';

export default function BuyerProfilePage({ onNavigate, user, onUserUpdate }) {
  const [draft, setDraft] = useState({ full_name: user?.full_name || '', email: user?.email || '', phone: user?.phone || '', address: user?.address || '' });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => setDraft({ full_name: user?.full_name || '', email: user?.email || '', phone: user?.phone || '', address: user?.address || '' }), [user]);
  function change(key, value) { setDraft(current => ({ ...current, [key]: value })); }
  async function save(event) {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      const { user: updated } = await patch('/account/profile', draft);
      onUserUpdate?.(updated); setMessage('Perubahan profil tersimpan.');
    } catch (error) { setMessage(error.message || 'Profil gagal disimpan.'); }
    finally { setBusy(false); }
  }
  return <BuyerAccountShell title="Profil Saya" onNavigate={onNavigate}>
    <div className="account-identity"><span>{(draft.full_name||'P').trim()[0]?.toUpperCase()}</span><div><b>{draft.full_name||'Akun Pembeli'}</b><small>Akun Pembeli</small></div><em>● Aktif</em></div>
    <form className="profile-form" onSubmit={save}>
      {[['full_name','Nama Lengkap','♙','text'],['email','Email','✉','email'],['phone','Nomor WhatsApp','⌕','tel'],['address','Alamat Domisili','⌖','text']].map(([key,label,icon,type])=><label key={key}>{label}<div><span>{icon}</span><input type={type} value={draft[key]} onChange={event=>change(key,event.target.value)} required={key==='full_name'||key==='email'}/></div></label>)}
      <button className="account-save" disabled={busy}>{busy?'Menyimpan…':'⊙ Simpan Perubahan'}</button>{message&&<small className="account-saved" role="status">{message}</small>}
    </form>
  </BuyerAccountShell>;
}
