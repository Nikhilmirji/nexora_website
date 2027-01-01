export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

export async function api(path, { method = 'GET', body, raw, headers = {} } = {}) {
  let response;
  try {
    response = await fetch(`/api/admin${path}`, {
      method,
      headers: { 'x-nexora': '1', ...(body ? { 'Content-Type': 'application/json' } : {}), ...headers },
      body: raw ?? (body ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw new ApiError('No connection to the server. Check your internet and try again.', 0);
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(data.error || 'Something went wrong. Try again.', response.status);
  return data;
}

export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => b.toString(16).padStart(2, '0')).join('');

function send(url, form, onProgress, what) {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('POST', url);
    request.upload.onprogress = (e) => e.lengthComputable && onProgress?.(e.loaded / e.total);
    request.onerror = () => reject(new ApiError('The upload was interrupted. Try again.', 0));
    request.onload = () => {
      let data = {};
      try {
        data = JSON.parse(request.responseText);
      } catch {
        // Handled below as a failed upload.
      }
      if (request.status === 200 && data.secure_url) resolve(data);
      else reject(new ApiError(data.error?.message ? `Cloudinary: ${data.error.message}` : `The ${what} could not be uploaded. Try again.`, request.status));
    };
    request.send(form);
  });
}

async function toCloud(file, kind, { folder, label = '', onProgress }) {
  const ticket = await api('/upload-ticket', { method: 'POST', body: { folder, label, kind } });
  const form = new FormData();
  Object.entries(ticket.fields).forEach(([key, value]) => form.append(key, value));
  form.append('file', file);
  const data = await send(ticket.url, form, onProgress, kind === 'video' ? 'video' : 'photo');
  return { url: data.secure_url, publicId: data.public_id, width: data.width, height: data.height };
}

/** Sends one already-cropped picture straight to Cloudinary. */
export const uploadImage = async (blob, options) => ({ ...(await toCloud(blob, 'image', options)), alt: '' });

const MAX_VIDEO_MB = 100;

export function uploadVideo(file, options) {
  if (file.size > MAX_VIDEO_MB * 1048576) throw new ApiError(`That video is ${Math.round(file.size / 1048576)} MB and the limit is ${MAX_VIDEO_MB} MB. Put it on YouTube and paste the link instead.`, 413);
  return toCloud(file, 'video', options);
}

/** Documents are kept with the website itself, not in the cloud. */
export function uploadDocument(file) {
  return api('/files', { method: 'POST', raw: file, headers: { 'Content-Type': 'application/octet-stream', 'x-file-name': encodeURIComponent(file.name) } });
}
