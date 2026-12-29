import LoginPage from '../pages/LoginPage.jsx';

export default function BuyerForgotPasswordRoute(props) {
  return <LoginPage {...props} mode="forgot" role="buyer"/>;
}
