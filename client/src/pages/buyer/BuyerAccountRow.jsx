import { BuyerIcon } from './BuyerUi.jsx';

export default function BuyerAccountRow({ icon, title, detail, right, onClick }) {
  const Tag = onClick ? 'button' : 'div';
  return <Tag className="account-detail-row" onClick={onClick} type={onClick ? 'button' : undefined}>
    <span className="account-detail-icon"><BuyerIcon name={icon} size={12}/></span>
    <span><b>{title}</b>{detail&&<small>{detail}</small>}</span>
    {right&&<em>{right}</em>}{onClick&&<i>›</i>}
  </Tag>;
}
