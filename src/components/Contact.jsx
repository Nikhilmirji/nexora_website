import { useState } from 'react';
import { Check, Copy, Mail, Send } from 'lucide-react';
import { useContent } from '@/lib/content';
import NexoraMap from './NexoraMap';
import { siteSocials } from './SocialLinks';
import { Heading, Reveal } from './Section';

/** Breaks an address after its @ if it does not fit on one line. */
const Address = ({ children }) => { const [name, place] = children.split('@'); return <>{name}{place && <>@<wbr />{place}</>}</>; };

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); } catch { return; }
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };
  return <button type="button" onClick={copy} className="btn btn-ghost">{copied ? <Check size={17} className="text-primary" /> : <Copy size={17} />} <span role="status">{copied ? 'Copied' : 'Copy'}</span></button>;
}

export default function Contact() {
  const { settings } = useContent();
  const socials = settings.socials.filter((s) => s.kind !== 'email');
  const [main, ...others] = settings.socials.filter((s) => s.kind === 'email').map((s) => ({ ...s, address: s.url.replace(/^mailto:/i, '') }));

  return (
    <section id="contact" className="py-16">
      <div className="shell">
        <Heading title="Contact Us" intro={main ? 'Write to us, or follow us to stay updated with everything Nexora.' : 'Follow us on social media to stay updated with everything Nexora.'} />
        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr] lg:gap-8">
          <Reveal className="max-lg:order-2"><NexoraMap /></Reveal>
          <div className="flex min-w-0 flex-col gap-6 lg:gap-8">
            {main && (
              <Reveal delay={0.1} className="edge rounded-3xl">
                <div className="mail-card rounded-3xl border-2 border-primary/50 p-6 sm:p-8">
                  <p className="flex items-center gap-3 font-semibold text-text-secondary"><span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary text-[#02093d]"><Mail size={23} /></span> Write to us</p>
                  <a href={main.url} className="mt-5 block break-words text-[clamp(1.5rem,6.6vw,2.1rem)] font-bold leading-tight text-white transition-colors hover:text-primary lg:text-[clamp(1.45rem,2.15vw,1.95rem)]"><Address>{main.address}</Address></a>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <a href={main.url} className="btn btn-primary"><Send size={17} /> Send an email</a>
                    <CopyButton text={main.address} />
                  </div>
                  {others.length > 0 && (
                    <ul className="mt-6 space-y-1 border-t border-white/10 pt-4">
                      {others.map((mail) => <li key={mail.id}><a href={mail.url} className="flex min-h-11 items-center break-all font-semibold text-text-secondary transition-colors hover:text-primary">{mail.address}</a></li>)}
                    </ul>
                  )}
                </div>
              </Reveal>
            )}
            {socials.length > 0 && (
              <Reveal delay={0.2} className="flex flex-1 flex-col rounded-3xl border border-white/10 bg-surface p-5 sm:p-8">
                <h3 className="text-xl font-bold text-white">Follow <span className="text-primary">Nexora</span></h3>
                <ul className="mt-5 grid flex-1 grid-cols-[repeat(auto-fit,minmax(80px,1fr))] gap-3">
                  {socials.map((s) => {
                    const [name, Icon] = siteSocials[s.kind];
                    return (
                      <li key={s.id}>
                        <a href={s.url} target="_blank" rel="noopener noreferrer" className="group flex h-full min-h-28 flex-col items-center justify-center gap-3 rounded-2xl border border-white/10 bg-surface-2 px-2 py-5 text-center text-text-secondary transition duration-300 hover:-translate-y-1 hover:border-primary/60 hover:text-primary">
                          <Icon size={30} className="transition duration-300 group-hover:scale-110 group-hover:drop-shadow-[0_0_12px_rgba(0,240,255,0.8)]" />
                          <span className="text-sm font-semibold">{name}</span>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </Reveal>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
