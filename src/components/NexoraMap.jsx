import { useState } from 'react';
import { Hand, LocateFixed } from 'lucide-react';

const MAP = 'https://maps.google.com/maps?q=Nitte+Meenakshi+Institute+of+Technology&t=&z=15&ie=UTF8&iwloc=&output=embed';

/**
 * Google's map with our own pin. Google puts the campus exactly in the middle, so the pin stands there,
 * over the pin and the name Google draws. A page cannot follow a map that is dragged, so as soon as
 * someone wants to move it, our pin makes room for Google's, and one button brings it back.
 */
export default function NexoraMap() {
  const [moving, setMoving] = useState(false);
  const [round, setRound] = useState(0);

  return (
    <div className="nexora-map group" data-moving={moving || undefined}>
      <iframe key={round} src={MAP} title="Map of NMIT, where Nexora is" loading="lazy" allowFullScreen referrerPolicy="no-referrer-when-downgrade" />
      {!moving && (
        // Everything but Google's own card in the corner, which leads to directions.
        <button type="button" aria-label="Move the map" onClick={() => setMoving(true)} className="map-shield">
          <span className="map-hint"><Hand size={15} /> Click to move the map</span>
        </button>
      )}
      <div className="map-pin" aria-hidden={moving}>
        <span className="map-pulse" />
        <p className="map-name"><b>NE<span className="text-yellow">X</span>ORA NMIT</b><span>Yelahanka, Bengaluru</span></p>
        <span className="map-tip" />
        <span className="map-face"><img src="/assets/logo.png" alt="" width="96" height="96" /></span>
      </div>
      {moving && (
        <button type="button" onClick={() => { setMoving(false); setRound((n) => n + 1); }} className="absolute right-3 top-3 z-10 flex min-h-11 items-center gap-2 rounded-xl border border-primary/60 bg-surface px-4 text-sm font-bold text-white transition-colors hover:text-primary">
          <LocateFixed size={17} className="text-primary" /> Back to Nexora
        </button>
      )}
    </div>
  );
}
