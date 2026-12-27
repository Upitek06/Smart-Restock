import { BuyerIcon } from './BuyerUi.jsx';

export default function BuyerAccountRow({ icon, title, detail, right, onClick }) {
  return <button className="account-detail-row" onClick={onClick}>
    <span className="account-detail-icon"><BuyerIcon name={icon} size={12}/></span>
    <span><b>{title}</b>{detail&&<small>{detail}</small>}</span>
    {right&&<em>{right}</em>}{onClick&&<i>›</i>}
  </button>;
}
