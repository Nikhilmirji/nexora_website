/** Turns what an admin typed into a safe address, or null when it is not a link. */
export function toHref(raw) {
  const value = raw.trim();
  if (/^(https?:\/\/|mailto:|tel:)/i.test(value)) return value;
  if ((value.startsWith('/') && !value.startsWith('//')) || value.startsWith('#')) return value;
  if (/^[^\s@:/]+@[^\s@/]+\.[^\s@/]+$/.test(value)) return `mailto:${value}`;
  if (/^[\w-]+(\.[\w-]+)+([/?#]\S*)?$/.test(value)) return `https://${value}`;
  return null;
}

const seconds = (value) => {
  if (!value) return 0;
  if (/^\d+s?$/.test(value)) return parseInt(value, 10);
  const [, h = 0, m = 0, s = 0] = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(value) || [];
  return Number(h) * 3600 + Number(m) * 60 + Number(s);
};

/** Works out how to play a video link inside the page. Returns null for sites that cannot be embedded. */
export function embedOf(raw) {
  let url;
  try {
    url = new URL(toHref(raw || '') || '');
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www|m)\./, '');
  const path = url.pathname.split('/').filter(Boolean);
  if (['youtu.be', 'youtube.com', 'youtube-nocookie.com'].includes(host)) {
    const id = host === 'youtu.be' ? path[0] : url.searchParams.get('v') || (['shorts', 'embed', 'live'].includes(path[0]) && path[1]);
    if (!/^[\w-]{11}$/.test(id || '')) return null;
    const start = seconds(url.searchParams.get('t') || url.searchParams.get('start'));
    return { site: 'YouTube', tall: path[0] === 'shorts', src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0${start ? `&start=${start}` : ''}`, poster: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` };
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const at = path.findIndex((p) => /^\d+$/.test(p));
    if (at < 0) return null;
    const key = url.searchParams.get('h') || (/^[a-f0-9]{8,}$/.test(path[at + 1] || '') ? path[at + 1] : '');
    return { site: 'Vimeo', src: `https://player.vimeo.com/video/${path[at]}${key ? `?h=${key}` : ''}` };
  }
  if (host === 'drive.google.com' && path[0] === 'file' && path[1] === 'd' && path[2]) return { site: 'Google Drive', src: `https://drive.google.com/file/d/${path[2]}/preview` };
  if (host === 'instagram.com') {
    const at = path.findIndex((p) => ['p', 'reel', 'reels', 'tv'].includes(p));
    if (at >= 0 && path[at + 1]) return { site: 'Instagram', tall: true, src: `https://www.instagram.com/${path[at] === 'reels' ? 'reel' : path[at]}/${path[at + 1]}/embed` };
  }
  if (url.protocol === 'https:' && /\.(mp4|webm|m4v|mov)$/i.test(url.pathname)) return { site: 'file', file: url.href };
  return null;
}
