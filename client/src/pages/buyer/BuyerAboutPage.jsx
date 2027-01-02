import { useState } from 'react';
import { BuyerIcon } from './BuyerUi.jsx';
import BuyerAccountShell from './BuyerAccountShell.jsx';
import BuyerAccountRow from './BuyerAccountRow.jsx';
import '../../assets/css/BuyerApp.css';
import packageInfo from '../../../package.json';

export default function BuyerAboutPage({ onNavigate, onLogout, user }) {
  const [feedback, setFeedback] = useState('');
  return <BuyerAccountShell title="Tentang SegarTrack" onNavigate={onNavigate} onLogout={onLogout} user={user}>
    <section className="account-detail-card about-card"><div className="about-brand"><span><BuyerIcon name="leaf" size={15}/></span><div><b>SegarTrack</b><small>Pantau kesegaran susu pasteurisasi harian</small></div></div><h2>Informasi Aplikasi</h2>
      <BuyerAccountRow icon="spark" title="Versi Aplikasi" right={`v${packageInfo.version}`} onClick={() => setFeedback(`SegarTrack versi ${packageInfo.version}`)}/>
      <BuyerAccountRow icon="shield" title="Ketentuan & Privasi" right="Dokumen" onClick={() => setFeedback('Dokumen ketentuan dan privasi belum tersedia di aplikasi.')}/>
      <BuyerAccountRow icon="check" title="Pembaruan" right="Info rilis" onClick={() => setFeedback('Versi aplikasi mengikuti rilis yang dipasang oleh pengelola.')}/>
      {feedback&&<p className="about-feedback">{feedback}</p>}
    </section>
  </BuyerAccountShell>;
}
