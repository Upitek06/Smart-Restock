import LoginPage from '../pages/LoginPage.jsx';

export default function BuyerLoginRoute(props) {
  return <LoginPage {...props} mode="login" role="buyer"/>;
}
