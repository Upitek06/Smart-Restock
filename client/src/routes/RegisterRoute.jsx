import SellerAuthPage from '../pages/seller/SellerAuthPage.jsx';

export default function RegisterRoute(props) {
  return <SellerAuthPage {...props} mode="register" loginPath="/login/buyer"/>;
}
