import { Link } from 'react-router-dom';
import { useContent } from '@/lib/content';
import { siteSocials } from './SocialLinks';

export default function Footer() {
  const { settings } = useContent();
  return (
    <footer className="border-t border-white/[0.07] bg-bg-dark/70">
      <div className="shell flex flex-col items-center justify-between gap-6 py-10 sm:flex-row">
        <Link to="/" className="flex items-center gap-3">
          <img src="/assets/logo.png" alt="" width="40" height="40" loading="lazy" className="size-10" />
          <span className="text-sm leading-snug text-text-secondary"><b className="block text-white">Nexora</b>{settings.subtitle}</span>
        </Link>
        <p className="text-center text-sm text-text-dim">&copy; {new Date().getFullYear()} Nexora. All rights reserved.</p>
        <div className="flex gap-2">
          {settings.socials.map((s) => {
            const [label, Icon] = siteSocials[s.kind];
            return (
              <a key={s.id} href={s.url} target={s.kind === 'email' ? undefined : '_blank'} rel="noopener noreferrer" aria-label={label} className="grid size-11 place-items-center rounded-xl border border-white/10 text-text-secondary transition-colors hover:border-primary hover:text-primary">
                <Icon size={18} />
              </a>
            );
          })}
        </div>
      </div>
    </footer>
  );
}
