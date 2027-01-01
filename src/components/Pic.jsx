import { useState } from 'react';
import { sized, srcSet } from '@/lib/media';

/** Shows an image exactly as it was cropped, at the size the screen needs. */
export default function Pic({ image, sizes = '100vw', alt, className = '', eager = false, ...rest }) {
  const [loaded, setLoaded] = useState(false);
  if (!image) return null;
  return (
    <img
      src={sized(image, 720)}
      srcSet={srcSet(image)}
      sizes={sizes}
      width={image.width}
      height={image.height}
      alt={alt ?? image.alt ?? ''}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
      draggable={false}
      ref={(node) => { if (node?.complete && !loaded) setLoaded(true); }}
      onLoad={() => setLoaded(true)}
      onError={() => setLoaded(true)}
      className={`bg-white/[0.04] transition-opacity duration-500 ${loaded ? 'opacity-100' : 'opacity-0'} ${className}`}
      {...rest}
    />
  );
}
