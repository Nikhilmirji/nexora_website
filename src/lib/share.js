/** Pictures for shared links. 1200 × 630 is what WhatsApp, LinkedIn and the others show in full. */
const SIZE = { width: 1200, height: 630 };

/** Every page that is not an event: the club logo with its name. */
export const CLUB_PICTURE = { url: '/assets/share.jpg', type: 'image/jpeg', ...SIZE };

/**
 * An event shows its banner, whole, whatever shape it has. A blurred copy of it fills the rest. An
 * event without a banner gets a picture with its name and date, drawn by server/share.js.
 */
export function eventPicture({ banner, slug }) {
  if (!banner) return { url: `/share/${slug}.png`, type: 'image/png', ...SIZE };
  if (!banner.publicId) return { url: banner.url, width: banner.width, height: banner.height };
  const layer = encodeURIComponent(banner.publicId.replaceAll('/', ':'));
  const steps = `c_fill,w_1200,h_630/e_blur:1800/e_brightness:-35/l_${layer}/c_fit,w_1200,h_630/fl_layer_apply,g_center/f_jpg,q_auto`;
  return { url: banner.url.replace('/upload/', `/upload/${steps}/`), type: 'image/jpeg', ...SIZE };
}
