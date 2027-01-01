import { Github, Globe, Instagram, Linkedin, Mail, MessageCircle, Youtube } from 'lucide-react';

export const XLogo = ({ size = 24, className = '' }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const KINDS = [
  ['linkedin', 'LinkedIn', Linkedin],
  ['github', 'GitHub', Github],
  ['instagram', 'Instagram', Instagram],
  ['twitter', 'Twitter (X)', XLogo],
  ['portfolio', 'Website', Globe],
];

/** One small button per link. People without a link simply have no button. */
export default function SocialLinks({ links, name, className = '' }) {
  const shown = KINDS.filter(([key]) => links?.[key]);
  if (!shown.length) return null;
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`}>
      {shown.map(([key, label, Icon]) => (
        <a
          key={key}
          href={links[key]}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${name} on ${label}`}
          title={label}
          className="grid size-8 place-items-center rounded-lg border border-white/10 bg-white/[0.04] text-primary transition-colors duration-200 hover:border-primary hover:bg-primary hover:text-[#02093d] max-md:size-9"
        >
          <Icon size={15} />
        </a>
      ))}
    </div>
  );
}

export const siteSocials = {
  instagram: ['Instagram', Instagram],
  linkedin: ['LinkedIn', Linkedin],
  twitter: ['X (Twitter)', XLogo],
  github: ['GitHub', Github],
  youtube: ['YouTube', Youtube],
  discord: ['Discord', MessageCircle],
  whatsapp: ['WhatsApp', MessageCircle],
  website: ['Website', Globe],
  email: ['Email', Mail],
};
