import LoginPage from '../pages/LoginPage.jsx';

export default function SellerLoginRoute(props) {
  return <LoginPage {...props} mode="login" role="seller"/>;
}
