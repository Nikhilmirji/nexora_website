import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useContent } from '@/lib/content';
import { longDate } from '@/lib/events';
import { ratioOf } from '@/lib/media';
import Pic from '@/components/Pic';
import PhotoWall from '@/components/PhotoWall';
import { Heading, Reveal } from '@/components/Section';
import Footer from '@/components/Footer';

const FRAME = 4 / 3;
const printStyle = ({ image }) => {
  const ratio = ratioOf(image);
  return { aspectRatio: ratio, ...(ratio >= FRAME ? { width: '100%' } : { height: '100%' }) };
};

function AlbumCard({ album, delay }) {
  const cover = album.photos.find((p) => p.featured) || album.photos[0];
  const behind = album.photos.filter((p) => p !== cover).slice(0, 2);
  return (
    <Reveal delay={delay}>
      <Link to={`/gallery/${album.slug}`} className="group block">
        {/* Like prints on a table: each keeps its own shape, and two more fan out on hover. */}
        <div className="mx-3 mt-4 grid aspect-[4/3] place-items-center [&>*]:[grid-area:1/1]">
          {behind.map((photo, i) => (
            <span
              key={photo.id}
              style={printStyle(photo)}
              className={`overflow-hidden rounded-xl border border-white/15 bg-surface-2 transition-transform duration-500 ease-out ${
                i ? 'rotate-[5deg] group-hover:translate-x-4 group-hover:rotate-[9deg]' : '-rotate-[4deg] group-hover:-translate-x-4 group-hover:-rotate-[8deg]'
              }`}
            >
              <Pic image={photo.image} alt="" sizes="360px" className="size-full brightness-50" />
            </span>
          ))}
          {cover ? (
            <span style={printStyle(cover)} className="relative z-10 overflow-hidden rounded-xl border border-white/20 bg-surface-2 shadow-2xl shadow-black/60 transition-transform duration-500 group-hover:-translate-y-1">
              <Pic image={cover.image} alt="" sizes="(min-width: 640px) 380px, 90vw" className="size-full" />
            </span>
          ) : (
            <span className="grid size-full place-items-center rounded-xl border border-dashed border-white/20 text-sm text-text-secondary">Photos coming soon</span>
          )}
        </div>
        <h2 className="mt-6 text-xl font-bold text-white transition-colors group-hover:text-primary">{album.title}</h2>
        <p className="mt-1 text-sm text-text-secondary">
          {[longDate(album.date), `${album.photos.length} ${album.photos.length === 1 ? 'photo' : 'photos'}`].filter(Boolean).join(', ')}
        </p>
      </Link>
    </Reveal>
  );
}

export default function GalleryPage() {
  const { gallery } = useContent();
  const { slug } = useParams();
  const navigate = useNavigate();
  const album = gallery.find((s) => s.slug === slug);

  if (slug) {
    return (
      <>
        <div className="shell min-h-svh pb-24 pt-32">
          <Link to="/gallery" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-text-secondary transition-colors hover:text-primary">
            <ArrowLeft size={17} /> All albums
          </Link>
          {album ? (
            <>
              <header className="mb-10 mt-4 max-w-3xl">
                <h1 className="text-balance text-4xl font-bold leading-tight text-white md:text-5xl">{album.title}</h1>
                {album.date && <p className="mt-3 text-primary">{longDate(album.date)}</p>}
                {album.description && <p className="mt-3 leading-relaxed text-text-secondary">{album.description}</p>}
              </header>
              {gallery.length > 1 && (
                <label className="mb-8 block w-fit text-sm text-text-secondary">
                  <span className="mr-3">Album</span>
                  <select value={album.slug} onChange={(e) => navigate(`/gallery/${e.target.value}`)} className="min-h-11 rounded-lg border border-white/15 bg-surface px-3 text-white">
                    {gallery.map((s) => <option key={s.id} value={s.slug}>{s.title}</option>)}
                  </select>
                </label>
              )}
              {album.photos.length ? <PhotoWall key={album.id} photos={album.photos} title={album.title} /> : <p className="py-16 text-center text-text-secondary">Photos from this album are coming soon.</p>}
            </>
          ) : (
            <p className="py-24 text-center text-text-secondary">This album does not exist any more.</p>
          )}
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <div className="shell min-h-svh pb-24 pt-36">
        <Heading as="h1" title="Our Gallery" intro="Orientation days, workshops, hackathons and everything in between." />
        {gallery.length ? (
          <div className={`grid gap-x-8 gap-y-14 ${['', 'mx-auto max-w-xl', 'mx-auto max-w-4xl sm:grid-cols-2'][gallery.length] ?? 'sm:grid-cols-2 lg:grid-cols-3'}`}>
            {gallery.map((a, i) => <AlbumCard key={a.id} album={a} delay={(i % 3) * 0.08} />)}
          </div>
        ) : (
          <p className="py-16 text-center text-text-secondary">The first photos are on their way.</p>
        )}
      </div>
      <Footer />
    </>
  );
}
