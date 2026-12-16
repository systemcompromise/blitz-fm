const TOKEN_KEY = 'fm_token';

export const tokenStore = {
  get() {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token) {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* penyimpanan browser diblokir: sesi hanya bertahan sampai halaman ditutup */
    }
    this.memory = token;
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* abaikan */
    }
    this.memory = null;
  },
  current() {
    return this.get() ?? this.memory ?? null;
  },
};

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (handler) => {
  onUnauthorized = handler;
};

export function toQuery(params = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, value);
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

async function request(path, { method = 'GET', body, params, signal } = {}) {
  const headers = {};
  const token = tokenStore.current();
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload = body;
  if (body !== undefined && !(body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(`/api${path}${toQuery(params)}`, { method, headers, body: payload, signal });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Tidak dapat terhubung ke server. Periksa koneksi Anda.');
  }

  if (!response.ok) {
    const data = await response.json().catch(() => null);
    if (response.status === 401 && path !== '/auth/login') onUnauthorized();
    const error = new Error(data?.message || `Permintaan gagal (${response.status}).`);
    error.status = response.status;
    throw error;
  }
  return response;
}

export async function api(path, options) {
  const response = await request(path, options);
  return response.json();
}

/** Unduh file dari API (token dikirim lewat header, bukan URL). */
export async function download(path, params) {
  const response = await request(path, { params });
  const blob = await response.blob();
  const name = /filename="([^"]+)"/.exec(response.headers.get('content-disposition') ?? '')?.[1] ?? 'unduhan';
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return name;
}

/** Gambar yang butuh token: diambil lalu dijadikan URL lokal (panggil URL.revokeObjectURL setelahnya). */
export async function blobUrl(path, signal) {
  const response = await request(path, { signal });
  return URL.createObjectURL(await response.blob());
}

/** Kirim FormData dengan info kemajuan unggah (untuk foto lewat jaringan seluler). */
export function postForm(path, body, onProgress) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `/api${path}`);
    xhr.upload.onprogress = (event) => event.lengthComputable && onProgress?.(event.loaded / event.total);
    xhr.onload = () => {
      let data = null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        /* balasan bukan JSON */
      }
      if (xhr.status >= 200 && xhr.status < 300 && data) return resolve(data);
      const error = new Error(data?.message || `Pengiriman gagal (${xhr.status}).`);
      error.errors = data?.errors;
      return reject(error);
    };
    xhr.onerror = () => reject(new Error('Tidak dapat terhubung ke server. Periksa koneksi, lalu tekan Kirim lagi.'));
    xhr.send(body);
  });
}
