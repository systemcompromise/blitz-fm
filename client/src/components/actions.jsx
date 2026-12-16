// Tombol unduh/cetak dan aksi baris.
import { Eye, FileSpreadsheet, FileText, Pencil, Trash2 } from 'lucide-react';
import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../context/feedback.jsx';
import { download } from '../lib/api.js';
import { Button } from './ui.jsx';

/** [kunciYangSedangDiunduh, jalankan(kunci, path, params)] */
export function useDownload() {
  const toast = useToast();
  const [busy, setBusy] = useState('');
  const run = useCallback(
    async (key, path, params) => {
      setBusy(key);
      try {
        const name = await download(path, params);
        toast.success(`${name} diunduh.`);
      } catch (error) {
        toast.error(error.message);
      } finally {
        setBusy('');
      }
    },
    [toast],
  );
  return [busy, run];
}

export function RowActions({ formKey, row, onDelete }) {
  const navigate = useNavigate();
  const [busy, run] = useDownload();
  const small = (label, icon, onClick, { className = '', ...extra } = {}) => (
    <Button
      variant="ghost"
      size="sm"
      icon={icon}
      onClick={onClick}
      title={label}
      aria-label={`${label} ${row.serialNo}`}
      className={`max-md:flex-1 max-md:flex-col max-md:!gap-0.5 max-md:!px-1 md:!px-2 ${className}`}
      {...extra}
    >
      <span className="md:hidden">{label}</span>
    </Button>
  );
  const print = (ext) => run(ext, `/forms/${formKey}/${row._id}/print.${ext}`);

  return (
    <>
      {small('Lihat', Eye, () => navigate(`/${formKey}/${row._id}`))}
      {onDelete && small('Edit', Pencil, () => navigate(`/${formKey}/${row._id}/edit`))}
      {small('Word', FileText, () => print('docx'), { loading: busy === 'docx' })}
      {small('Excel', FileSpreadsheet, () => print('xlsx'), { loading: busy === 'xlsx' })}
      {onDelete && small('Hapus', Trash2, () => onDelete(row), { className: '!text-critical' })}
    </>
  );
}

export function PrintButtons({ formKey, id }) {
  const [busy, run] = useDownload();
  return (
    <>
      <Button icon={FileText} loading={busy === 'docx'} onClick={() => run('docx', `/forms/${formKey}/${id}/print.docx`)}>
        Cetak Word
      </Button>
      <Button icon={FileSpreadsheet} loading={busy === 'xlsx'} onClick={() => run('xlsx', `/forms/${formKey}/${id}/print.xlsx`)}>
        Cetak Excel
      </Button>
    </>
  );
}
