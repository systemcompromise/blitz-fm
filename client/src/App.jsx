import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { FORMS } from '@fm/shared';
import Layout from './components/Layout.jsx';
import { PageLoader } from './components/ui.jsx';
import { useAuth } from './context/auth.jsx';
import Dashboard from './pages/Dashboard.jsx';
import FormDetail from './pages/FormDetail.jsx';
import FormEditor from './pages/FormEditor.jsx';
import FormList from './pages/FormList.jsx';
import ImportUnits from './pages/ImportUnits.jsx';
import PublicForm from './pages/isi/PublicForm.jsx';
import PublicHome from './pages/isi/PublicHome.jsx';
import CostForm from './pages/sparepart/CostForm.jsx';
import Sparepart from './pages/sparepart/Sparepart.jsx';
import Login from './pages/Login.jsx';

function RequireAuth() {
  const { user, checking } = useAuth();
  const location = useLocation();
  if (checking) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return <Layout />;
}

// `key` memastikan state halaman direset saat pindah form/dokumen.
function FormPage({ page: Page }) {
  const { formKey, id } = useParams();
  if (!Object.hasOwn(FORMS, formKey)) return <Navigate to="/" replace />;
  return <Page key={`${formKey}-${id ?? 'baru'}`} form={FORMS[formKey]} id={id} />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      {/* Halaman pihak luar: tanpa login. */}
      <Route path="/isi" element={<PublicHome />} />
      <Route path="/isi/:formKey" element={<PublicForm />} />
      <Route element={<RequireAuth />}>
        <Route index element={<Dashboard />} />
        <Route path="units/import" element={<ImportUnits />} />
        <Route path="sparepart" element={<Sparepart />} />
        <Route path="sparepart/biaya/baru" element={<CostForm key="baru" />} />
        <Route path="sparepart/biaya/:id" element={<CostForm />} />
        <Route path=":formKey" element={<FormPage page={FormList} />} />
        <Route path=":formKey/baru" element={<FormPage page={FormEditor} />} />
        <Route path=":formKey/:id" element={<FormPage page={FormDetail} />} />
        <Route path=":formKey/:id/edit" element={<FormPage page={FormEditor} />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
