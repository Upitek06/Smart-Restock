import { useState } from 'react';
import { BuyerIcon } from './BuyerUi.jsx';
import BuyerAccountShell from './BuyerAccountShell.jsx';
import BuyerAccountRow from './BuyerAccountRow.jsx';
import '../../assets/css/BuyerApp.css';

export default function BuyerAboutPage({ onNavigate }) {
  const [feedback, setFeedback] = useState('');
  return <BuyerAccountShell title="Tentang SegarTrack" onNavigate={onNavigate}>
    <section className="account-detail-card about-card"><div className="about-brand"><span><BuyerIcon name="leaf" size={15}/></span><div><b>SegarTrack</b><small>Pantau kesegaran susu pasteurisasi harian</small></div></div><h2>Informasi Aplikasi</h2>
      <BuyerAccountRow icon="spark" title="Versi Aplikasi" right="v1.2.0" onClick={() => setFeedback('SegarTrack versi 1.2.0')}/>
      <BuyerAccountRow icon="shield" title="Ketentuan & Privasi" right="Terlindungi" onClick={() => setFeedback('Data akun dikelola dengan aman.')}/>
      <BuyerAccountRow icon="check" title="Pembaruan" right="Versi terbaru" onClick={() => setFeedback('Aplikasi sudah menggunakan versi terbaru.')}/>
      {feedback&&<p className="about-feedback">{feedback}</p>}
    </section>
  </BuyerAccountShell>;
}
