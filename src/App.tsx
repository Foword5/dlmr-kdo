import { Navigate, Route, Routes } from 'react-router-dom';
import { Center, Loader } from '@mantine/core';
import { useSession } from './auth/SessionProvider';
import Layout from './components/Layout';
import OfflineScreen from './components/OfflineScreen';
import LoginPage from './pages/LoginPage';
import SetPasswordPage from './pages/SetPasswordPage';
import WhoAreYouPage from './pages/WhoAreYouPage';
import MyListPage from './pages/MyListPage';
import OthersPage from './pages/OthersPage';
import PersonListPage from './pages/PersonListPage';
import ItemPage from './pages/ItemPage';
import SettingsPage from './pages/SettingsPage';
import ChangePasswordPage from './pages/ChangePasswordPage';

export function FullPageLoader() {
  return (
    <Center h="100dvh">
      <Loader />
    </Center>
  );
}

/** Garde de session : connexion, puis « Qui êtes-vous ? », puis l'appli. */
function Protected() {
  const { loading, session, me, peopleError } = useSession();
  if (loading) return <FullPageLoader />;
  if (!session) return <Navigate to="/connexion" replace />;
  if (!me && peopleError) return <OfflineScreen />;
  if (!me) return <WhoAreYouPage />;
  return <Layout />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/connexion" element={<LoginPage />} />
      <Route path="/mot-de-passe" element={<SetPasswordPage />} />
      <Route element={<Protected />}>
        <Route index element={<MyListPage />} />
        <Route path="listes" element={<OthersPage />} />
        <Route path="listes/:personId" element={<PersonListPage />} />
        <Route path="cadeau/:itemId" element={<ItemPage />} />
        <Route path="parametres" element={<SettingsPage />} />
        <Route path="parametres/mot-de-passe" element={<ChangePasswordPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
