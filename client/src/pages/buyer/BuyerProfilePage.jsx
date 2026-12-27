import { useState } from 'react';
import BuyerAccountShell from './BuyerAccountShell.jsx';
import '../../assets/css/BuyerApp.css';

export default function BuyerProfilePage({ onNavigate }) {
  const [saved, setSaved] = useState(false);
  return <BuyerAccountShell title="Profil Saya" onNavigate={onNavigate}>
    <div className="account-identity"><span>S</span><div><b>Sari Wulandari</b><small>Akun Pembeli · Bandung</small></div><em>● Aktif</em></div>
    <form className="profile-form" onSubmit={event => { event.preventDefault(); setSaved(true); }}>
      {['Nama Lengkap','Email','Nomor WhatsApp','Alamat Domisili'].map((label,index) => <label key={label}>{label}<div><span>{['♙','✉','⌕','⌖'][index]}</span><input defaultValue={['Sari Wulandari','sari.wulandari@email.com','+62 812-3456-7890','Kec. Sukajadi, Bandung'][index]}/></div></label>)}
      <button className="account-save">⊙ Simpan Perubahan</button>{saved&&<small className="account-saved">Perubahan profil tersimpan.</small>}
    </form>
  </BuyerAccountShell>;
}
