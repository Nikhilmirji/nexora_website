import { ArrowUpRight, Trophy } from 'lucide-react';
import { opensNow } from '@/lib/events';
import { SmartLink } from '@/components/RichText';

/** Sign-up links set by the admin: one for everybody, one for the teams picked for the final round. */
export default function EventButtons({ event, className = '', children }) {
  const { register, final } = opensNow(event);
  if (!register && !final && !children) return null;
  return (
    <div className={className}>
      <div className="flex flex-wrap gap-3 [justify-content:inherit]">
        {register && <SmartLink url={event.registerUrl} className="btn btn-primary">{event.registerLabel || 'Register now'} <ArrowUpRight size={18} /></SmartLink>}
        {final && <SmartLink url={event.finalUrl} className="btn btn-second"><Trophy size={17} /> {event.finalLabel || 'Final round registration'}</SmartLink>}
        {children}
      </div>
      {final && <p className="mt-3 text-sm text-yellow">{event.finalNote || 'The final round is only for selected teams.'}</p>}
    </div>
  );
}
