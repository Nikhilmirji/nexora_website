import { useCallback, useEffect, useRef, useState } from 'react';
import { ReactCrop, centerCrop, makeAspectCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { FlipHorizontal2, RotateCcw, RotateCw, ZoomIn } from 'lucide-react';
import { uploadImage } from './api';
import { useAdmin } from './store';
import { Modal } from './ui';

const SHAPES = [['Free', null], ['Original', 'original'], ['Square', 1], ['Portrait 4:5', 4 / 5], ['Portrait 3:4', 3 / 4], ['Landscape 4:3', 4 / 3], ['Wide 16:9', 16 / 9], ['Story 9:16', 9 / 16]];

async function readPicture(file) {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error(`"${file.name || 'This photo'}" cannot be opened here. Save it as JPG or PNG and try again.`);
  }
}

/** Turns and mirrors are baked into a canvas first, so the crop box always matches what you see. */
function turned(bitmap, turns, flip) {
  const swap = turns % 2 === 1;
  const canvas = document.createElement('canvas');
  canvas.width = swap ? bitmap.height : bitmap.width;
  canvas.height = swap ? bitmap.width : bitmap.height;
  const ctx = canvas.getContext('2d');
  ctx.translate(canvas.width / 2, canvas.height / 2);
  if (flip) ctx.scale(-1, 1);
  ctx.rotate((turns * Math.PI) / 2);
  ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
  return canvas;
}

const toBlob = (canvas, type, quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality));

/** Only the pixels inside the crop box are exported. The rest of the photo never leaves this device. */
async function exportCrop(source, crop, max) {
  const x = Math.round((crop.x / 100) * source.width);
  const y = Math.round((crop.y / 100) * source.height);
  const w = Math.max(1, Math.min(source.width - x, Math.round((crop.width / 100) * source.width)));
  const h = Math.max(1, Math.min(source.height - y, Math.round((crop.height / 100) * source.height)));
  const scale = Math.min(1, max / Math.max(w, h));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(w * scale));
  canvas.height = Math.max(1, Math.round(h * scale));
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, x, y, w, h, 0, 0, canvas.width, canvas.height);
  const webp = await toBlob(canvas, 'image/webp', 0.92);
  // Browsers without WebP export hand back a PNG, which would be far too heavy for photos.
  return webp?.type === 'image/webp' ? webp : toBlob(canvas, 'image/jpeg', 0.92);
}

const FULL = { unit: '%', x: 0, y: 0, width: 100, height: 100 };

export function CropDialog({ bitmap, aspect, max, step, onDone, onCancel, onSkip }) {
  const locked = aspect !== null;
  const [turns, setTurns] = useState(0);
  const [flip, setFlip] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [shape, setShape] = useState(locked ? aspect : null);
  const [crop, setCrop] = useState(FULL);
  const [view, setView] = useState(null);
  const [frame, setFrame] = useState({ w: 0, h: 0 });
  const [working, setWorking] = useState(false);
  const stage = useRef(null);
  const preview = useRef(null);

  const ratio = shape === 'original' && view ? view.canvas.width / view.canvas.height : shape || undefined;

  const fit = useCallback((canvas, wanted) => {
    if (!wanted) return FULL;
    return centerCrop(makeAspectCrop({ unit: '%', width: 100 }, wanted, canvas.width, canvas.height), canvas.width, canvas.height);
  }, []);

  useEffect(() => {
    const canvas = turned(bitmap, turns, flip);
    let url;
    let gone = false;
    canvas.toBlob((blob) => {
      if (gone) return;
      url = URL.createObjectURL(blob);
      setView({ canvas, url });
      setCrop(fit(canvas, shape === 'original' ? canvas.width / canvas.height : shape));
    }, 'image/webp', 0.9);
    return () => {
      gone = true;
      if (url) URL.revokeObjectURL(url);
    };
    // Changing the shape refits the box on its own, below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bitmap, turns, flip, fit]);

  useEffect(() => {
    const watch = new ResizeObserver(([entry]) => setFrame({ w: entry.contentRect.width, h: entry.contentRect.height }));
    watch.observe(stage.current);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!view || !preview.current) return;
    const { canvas } = view;
    const target = preview.current;
    const w = (crop.width / 100) * canvas.width;
    const h = (crop.height / 100) * canvas.height;
    if (w < 1 || h < 1) return;
    const scale = Math.min(320 / w, 260 / h);
    target.width = Math.max(1, w * scale);
    target.height = Math.max(1, h * scale);
    target.getContext('2d').drawImage(canvas, (crop.x / 100) * canvas.width, (crop.y / 100) * canvas.height, w, h, 0, 0, target.width, target.height);
  }, [crop, view]);

  const chooseShape = (value) => {
    setShape(value);
    if (view) setCrop(fit(view.canvas, value === 'original' ? view.canvas.width / view.canvas.height : value));
  };
  const finish = async (area) => {
    setWorking(true);
    onDone(await exportCrop(view.canvas, area, max));
  };

  let base = { width: 0, height: 0 };
  if (view && frame.w) {
    const scale = Math.min(frame.w / view.canvas.width, frame.h / view.canvas.height);
    base = { width: view.canvas.width * scale * zoom, height: view.canvas.height * scale * zoom };
  }
  const pixels = view ? [Math.round((crop.width / 100) * view.canvas.width), Math.round((crop.height / 100) * view.canvas.height)] : [0, 0];
  const usable = pixels[0] > 7 && pixels[1] > 7;
  const tool = 'grid size-10 place-items-center rounded-lg border border-white/15 text-white transition-colors hover:border-primary hover:text-primary';

  return (
    <Modal
      wide
      title={step ? `Crop photo ${step.at} of ${step.of}` : 'Crop photo'}
      onClose={onCancel}
      footer={(
        <>
          {onSkip && <button type="button" className="btn btn-ghost mr-auto" disabled={working} onClick={onSkip}>Use the rest without cropping</button>}
          <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
          <button type="button" className="btn btn-primary" disabled={!view || !usable || working} onClick={() => finish(crop)}>{step && step.at < step.of ? 'Crop and next' : 'Use this crop'}</button>
        </>
      )}
    >
      <div className="grid gap-5 lg:grid-cols-[1fr_250px]">
        <div ref={stage} className={`relative h-[46svh] rounded-xl bg-[#04040c] lg:h-[60svh] ${zoom > 1 ? 'overflow-auto' : 'overflow-hidden'}`}>
          <div className="grid min-h-full min-w-full place-items-center" style={{ width: 'max-content' }}>
            {view && base.width > 0 && (
              <ReactCrop crop={crop} aspect={ratio} keepSelection ruleOfThirds minWidth={16} minHeight={16} onChange={(_px, percent) => setCrop(percent)} style={base}>
                <img src={view.url} alt="Photo being cropped" draggable={false} style={{ ...base, maxWidth: 'none', maxHeight: 'none' }} />
              </ReactCrop>
            )}
          </div>
        </div>
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-2">
            <button type="button" className={tool} aria-label="Turn left" title="Turn left" onClick={() => setTurns((turns + 3) % 4)}><RotateCcw size={18} /></button>
            <button type="button" className={tool} aria-label="Turn right" title="Turn right" onClick={() => setTurns((turns + 1) % 4)}><RotateCw size={18} /></button>
            <button type="button" className={tool} aria-label="Mirror" title="Mirror" onClick={() => setFlip(!flip)}><FlipHorizontal2 size={18} /></button>
          </div>
          <label className="flex items-center gap-3 text-sm text-white">
            <ZoomIn size={18} className="shrink-0 text-text-secondary" />
            <span className="sr-only">Zoom</span>
            <input type="range" min="1" max="4" step="0.05" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="h-10 w-full accent-[#00f0ff]" />
          </label>
          {locked ? (
            <p className="text-sm leading-relaxed text-text-secondary">Drag the box to move it, or a corner to resize it. The shape is fixed so every card matches.</p>
          ) : (
            <div role="radiogroup" aria-label="Crop shape" className="flex flex-wrap gap-1.5">
              {SHAPES.map(([name, value]) => (
                <button key={name} type="button" role="radio" aria-checked={shape === value} onClick={() => chooseShape(value)} className={`min-h-9 rounded-lg border px-3 text-[13px] font-semibold transition-colors ${shape === value ? 'border-primary bg-primary text-[#02093d]' : 'border-white/15 text-text-secondary hover:text-white'}`}>{name}</button>
              ))}
            </div>
          )}
          <div className="max-lg:hidden">
            <p className="mb-2 text-sm font-semibold text-white">What visitors will see</p>
            <div className="grid place-items-center rounded-xl bg-[#04040c] p-3"><canvas ref={preview} className="max-h-[230px] max-w-full rounded-md" /></div>
          </div>
          <p className="text-[13px] tabular-nums text-text-secondary">{pixels[0]} × {pixels[1]} px{usable && Math.max(...pixels) < 500 && <span className="block text-yellow">Small crop, it may look soft on large screens.</span>}</p>
        </div>
      </div>
    </Modal>
  );
}

/** Choose photos, crop them one by one, upload them. `onImage` runs once for each finished photo. */
export function usePhotoPicker({ folder, aspect = null, max = 2400, label = '', multiple = false, onImage }) {
  const { fail } = useAdmin();
  const [job, setJob] = useState(null);
  const [busy, setBusy] = useState(0);
  const handler = useRef(onImage);
  useEffect(() => { handler.current = onImage; });

  const send = async (blob) => {
    setBusy(0.01);
    try {
      const image = await uploadImage(blob, { folder, label, onProgress: (part) => setBusy(Math.max(0.01, part)) });
      await handler.current(image);
      return true;
    } catch (error) {
      fail(error);
      return false;
    } finally {
      setBusy(0);
    }
  };

  /** Opens the next readable photo, reporting any that cannot be opened. */
  const open = async (files, at) => {
    for (let i = at; i < files.length; i++) {
      try {
        setJob({ files, at: i, bitmap: await readPicture(files[i]) });
        return;
      } catch (error) {
        fail(error);
      }
    }
    setJob(null);
  };

  const pick = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.multiple = multiple;
    input.hidden = true;
    input.onchange = () => {
      input.remove();
      if (input.files.length) open([...input.files], 0);
    };
    input.oncancel = () => input.remove();
    // Safari can forget an input that is not on the page.
    document.body.append(input);
    input.click();
  };

  const recrop = async (image) => {
    try {
      const response = await fetch(image.url);
      if (!response.ok) throw new Error('That photo could not be opened again. Choose it from your device instead.');
      open([await response.blob()], 0);
    } catch (error) {
      fail(error);
    }
  };

  const skipRest = async () => {
    const { files, at } = job;
    setJob(null);
    for (const file of files.slice(at)) {
      try {
        const bitmap = await readPicture(file);
        await send(await exportCrop(turned(bitmap, 0, false), FULL, max));
      } catch (error) {
        fail(error);
      }
    }
  };

  const dialog = job && (
    <CropDialog
      key={job.at}
      bitmap={job.bitmap}
      aspect={aspect}
      max={max}
      step={job.files.length > 1 ? { at: job.at + 1, of: job.files.length } : null}
      onCancel={() => setJob(null)}
      onSkip={multiple && aspect === null && job.files.length > 1 ? skipRest : null}
      onDone={(blob) => {
        const { files, at } = job;
        // The upload runs behind the next crop, so a batch goes quickly.
        send(blob);
        if (at + 1 < files.length) open(files, at + 1);
        else setJob(null);
      }}
    />
  );

  return { pick, open: (files) => open(files, 0), recrop, dialog, busy };
}
