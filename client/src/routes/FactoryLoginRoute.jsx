import LoginPage from '../pages/LoginPage.jsx';

export default function FactoryLoginRoute(props) {
  return <LoginPage {...props} mode="login" role="factory"/>;
}
