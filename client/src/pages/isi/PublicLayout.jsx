// Kerangka halaman publik: hanya logo, tanpa menu aplikasi.
import { Link } from 'react-router-dom';

export default function PublicLayout({ children }) {
  return (
    <div className="min-h-dvh">
      <header className="border-b border-slate-200 bg-white">
        <Link to="/isi" className="mx-auto flex h-14 max-w-2xl items-center gap-3 px-4">
          <img src="/logo-blitz.png" alt="Blitz" className="h-8 w-auto" />
          <span className="h-6 w-px bg-slate-200" aria-hidden="true" />
          <img src="/logo-charged.png" alt="Charged" className="h-9 w-auto" />
        </Link>
      </header>
      <main className="mx-auto max-w-2xl p-4">{children}</main>
    </div>
  );
}
