import { RouterProvider } from 'react-router';
import { router } from './routes';
import { AuthProvider } from './context/AuthContext';
import { CatalogProvider } from './context/CatalogContext';
import { Toaster } from './components/ui/sonner';

export default function App() {
  return (
    <AuthProvider>
      <CatalogProvider>
        <RouterProvider router={router} />
      </CatalogProvider>
      <Toaster />
    </AuthProvider>
  );
}
