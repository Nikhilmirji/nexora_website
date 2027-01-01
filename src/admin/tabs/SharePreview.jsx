import { pageSeo } from '@/lib/seo';
import { eventPicture } from '@/lib/share';

/** The page of an event as a message in WhatsApp shows it. */
export default function SharePreview({ content, event, saved }) {
  const { title, description } = pageSeo({ ...content, events: [event] }, `/${event.slug}`);
  // Without a banner the server draws the picture, from what was saved last.
  const picture = event.banner ? eventPicture(event).url : `/api/admin${eventPicture(saved).url}?v=${encodeURIComponent([saved.name, saved.dateText, saved.startAt, saved.endAt, saved.venue, saved.theme.accent, saved.theme.second].join())}`;
  return (
    <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
      <div className="w-full max-w-sm rounded-2xl rounded-tr-sm bg-[#005c4b] p-1.5 text-white">
        <div className="overflow-hidden rounded-xl bg-[#025144]">
          <img key={picture} src={picture} alt={`Shared picture of ${event.name}`} className="aspect-[1200/630] w-full bg-black/30 object-cover" />
          <div className="px-3 py-2.5">
            <b className="line-clamp-2 text-sm leading-snug">{title}</b>
            <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-white/70">{description}</p>
            <p className="mt-1 text-xs text-white/60">nexoravibe.in</p>
          </div>
        </div>
        <p className="break-all px-2 pb-1 pt-1.5 text-sm text-[#53bdeb]">https://nexoravibe.in/{event.slug}</p>
      </div>
      <p className="min-w-52 flex-1 text-sm leading-relaxed text-text-secondary">
        {event.banner
          ? 'The whole banner is shown. If its shape does not fit, a blurred copy of it fills the sides.'
          : 'This event has no banner yet, so a picture with its name and date is made for you. It is redrawn each time you save. Add a banner above to show that instead.'}
      </p>
    </div>
  );
}
