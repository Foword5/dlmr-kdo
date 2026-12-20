import { Navigate, Route, Routes } from 'react-router-dom';
import { Center, Loader } from '@mantine/core';
import { useSession } from './auth/SessionProvider';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import SetPasswordPage from './pages/SetPasswordPage';
import WhoAreYouPage from './pages/WhoAreYouPage';
import MyListPage from './pages/MyListPage';
import FamilyPage from './pages/FamilyPage';
import PersonListPage from './pages/PersonListPage';
import ItemPage from './pages/ItemPage';
import SettingsPage from './pages/SettingsPage';

export function FullPageLoader() {
  return (
    <Center h="100dvh">
      <Loader />
    </Center>
  );
}

/** Garde de session : connexion, puis « Qui êtes-vous ? », puis l'appli. */
function Protected() {
  const { loading, session, me } = useSession();
  if (loading) return <FullPageLoader />;
  if (!session) return <Navigate to="/connexion" replace />;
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
        <Route path="famille" element={<FamilyPage />} />
        <Route path="famille/:personId" element={<PersonListPage />} />
        <Route path="cadeau/:itemId" element={<ItemPage />} />
        <Route path="parametres" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
