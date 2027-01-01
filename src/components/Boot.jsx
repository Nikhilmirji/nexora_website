export const Boot = () => (
  <div className="grid min-h-svh place-items-center bg-bg-dark" role="status" aria-label="Loading">
    <img src="/assets/logo.png" alt="" width="96" height="96" className="size-24 animate-pulse" />
  </div>
);

export const PageLoading = () => (
  <div className="grid min-h-[80svh] place-items-center" role="status" aria-label="Loading page">
    <span className="size-9 animate-spin rounded-full border-2 border-white/15 border-t-primary" />
  </div>
);

export const LoadProblem = ({ onRetry }) => (
  <div className="grid min-h-svh place-items-center bg-bg-dark px-6 text-center">
    <div>
      <img src="/assets/logo.png" alt="" width="80" height="80" className="mx-auto size-20" />
      <h1 className="mt-6 text-2xl font-bold text-white">The site could not load its content</h1>
      <p className="mt-2 text-text-secondary">Check your connection, then try again.</p>
      <button type="button" onClick={onRetry} className="btn btn-primary mt-6">Try again</button>
    </div>
  </div>
);
