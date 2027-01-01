let library;

/** Mozilla's PDF reader. It is large, so it is only downloaded when somebody opens a document. */
function pdfjs() {
  library ??= Promise.all([
    import('pdfjs-dist/legacy/build/pdf.min.mjs'),
    import('pdfjs-dist/legacy/build/pdf.worker.min.mjs?url'),
  ]).then(([lib, worker]) => {
    lib.GlobalWorkerOptions.workerSrc = worker.default;
    return lib;
  }).catch((error) => {
    library = null;
    throw error;
  });
  return library;
}

/** Opens a PDF and draws its pages, or parts of them, when they are needed. */
export async function openPdf(url) {
  const lib = await pdfjs();
  const helpers = `${window.location.origin}/files/reader`;
  const task = lib.getDocument({
    url, cMapUrl: `${helpers}/cmaps/`, standardFontDataUrl: `${helpers}/standard_fonts/`, wasmUrl: `${helpers}/wasm/`,
    // The plain JavaScript decoders work without loosening the site's security policy.
    useWasm: false,
  });
  const doc = await task.promise;
  /** A page as a picture, or only the part of it that starts at `top` and is `height` tall. `signal` stops the work. */
  const draw = async (number, width, top = 0, height, signal) => {
    const page = await doc.getPage(number);
    signal?.throwIfAborted();
    const canvas = document.createElement('canvas');
    const viewport = page.getViewport({ scale: width / page.getViewport({ scale: 1 }).width, offsetY: -top });
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(height ?? viewport.height);
    const work = page.render({ canvas, viewport, background: '#ffffff' });
    const stop = () => work.cancel();
    signal?.addEventListener('abort', stop);
    await work.promise.finally(() => signal?.removeEventListener('abort', stop));
    return canvas;
  };

  /** How tall each page is, for a width of 1. */
  const shapes = await Promise.all(Array.from({ length: doc.numPages }, async (_, i) => {
    const { width, height } = (await doc.getPage(i + 1)).getViewport({ scale: 1 });
    return height / width;
  }));
  return { count: doc.numPages, shapes, draw, close: () => { task.destroy(); } };
}

/** How many pages a PDF has. */
export async function countPages(url) {
  const pdf = await openPdf(url);
  pdf.close();
  return pdf.count;
}
