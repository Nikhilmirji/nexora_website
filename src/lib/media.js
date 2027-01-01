const STEPS = [160, 320, 480, 720, 1080, 1600, 2200];

/** Cloudinary picks the best format and quality. We only ask for the size we need, never a crop. */
export function sized(image, width) {
  if (!image) return '';
  if (!image.url.includes('/image/upload/')) return image.url;
  return image.url.replace('/image/upload/', `/image/upload/f_auto,q_auto,c_limit,w_${width}/`);
}

export function srcSet(image) {
  if (!image?.url.includes('/image/upload/')) return undefined;
  const widths = STEPS.filter((w) => w < image.width);
  const next = STEPS.find((w) => w >= image.width);
  if (next) widths.push(next);
  return widths.map((w) => `${sized(image, w)} ${Math.min(w, image.width)}w`).join(', ');
}

/** A light MP4 that every phone can play, then the original in case Cloudinary cannot convert it. */
export const videoSources = (video) => [
  { src: video.url.replace('/video/upload/', '/video/upload/f_mp4,vc_h264,q_auto,c_limit,w_1280/').replace(/\.\w+$/, '.mp4'), type: 'video/mp4' },
  { src: video.url },
];

export const videoPoster = (video, width = 1080) => video.url.replace('/video/upload/', `/video/upload/so_0,f_jpg,q_auto,c_limit,w_${width}/`).replace(/\.\w+$/, '.jpg');

export const ratioOf = (image) => (image ? image.width / image.height : 1);

/** `own` marks a document that only a signed-in admin may open, in the admin panel and its previews. */
export const fileUrl = (file, download = false) =>
  `${file.own ? '/api/admin' : ''}/files/${file.id}/${encodeURIComponent(file.name)}${download ? '?download=1' : ''}`;

export function fileSize(bytes) {
  if (!bytes) return '0 KB';
  if (bytes < 1048576) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1048576).toFixed(bytes < 10485760 ? 1 : 0)} MB`;
}
