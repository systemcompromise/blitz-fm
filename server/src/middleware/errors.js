export class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    // Rincian per isian, mis. { 'items.charger.tipe': 'Wajib diisi' }.
    this.errors = errors;
  }
}

export function notFoundApi(req, res) {
  res.status(404).json({ message: 'Endpoint tidak ditemukan.' });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) return res.status(err.status).json({ message: err.message, errors: err.errors });
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({ message: 'Data tidak valid. Periksa kembali isian Anda.' });
  }
  if (err.name === 'MulterError') {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Ukuran file terlalu besar.' : 'Unggah file gagal.';
    return res.status(400).json({ message });
  }
  if (err.type === 'entity.parse.failed') return res.status(400).json({ message: 'Format data tidak valid.' });
  if (err.type === 'entity.too.large') return res.status(413).json({ message: 'Data terlalu besar.' });
  if (err.code === 11000) return res.status(409).json({ message: 'Data dengan kunci yang sama sudah ada.' });

  console.error(err);
  return res.status(500).json({ message: 'Terjadi kesalahan pada server.' });
}
