import SellerAuthPage from '../pages/seller/SellerAuthPage.jsx';

export default function ForgotPasswordRoute(props) {
  return <SellerAuthPage {...props} mode="forgot" loginPath="/login/buyer"/>;
}
