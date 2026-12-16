// Alamat form publik untuk dibagikan ke pihak luar.
import { Copy, ExternalLink } from 'lucide-react';
import { useId } from 'react';
import { useToast } from '../context/feedback.jsx';
import { Button } from './ui.jsx';

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

export default function PublicLink({ formKey }) {
  const toast = useToast();
  const id = useId();
  const url = `${window.location.origin}/isi/${formKey}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Clipboard API hanya tersedia di HTTPS/localhost; pakai cara lama.
      const input = document.getElementById(id);
      input.select();
      if (!document.execCommand('copy')) return toast.error('Salin alamatnya secara manual.');
    }
    return toast.success('Link form publik disalin.');
  };

  return (
    <div className="card mb-3 p-3">
      <label htmlFor={id} className="block text-sm font-semibold">
        Link form publik (tanpa login)
      </label>
      <p className="mb-2 text-xs text-muted">Bagikan ke pihak luar. Semua isian dan foto wajib, hasilnya langsung masuk ke daftar ini.</p>
      <div className="flex flex-wrap gap-2">
        <input id={id} className="control min-w-0 flex-1 basis-56" readOnly value={url} onFocus={(e) => e.target.select()} />
        <Button icon={Copy} onClick={copy}>
          Salin
        </Button>
        <a className="btn btn-secondary" href={url} target="_blank" rel="noreferrer">
          <ExternalLink className="size-4" aria-hidden="true" /> Buka
        </a>
      </div>
      {LOCAL_HOSTS.includes(window.location.hostname) && (
        <p className="mt-2 text-xs text-muted">Alamat "localhost" hanya bisa dibuka di komputer ini. Untuk HP atau pihak luar, lihat README bagian "Membuka dari HP".</p>
      )}
    </div>
  );
}
