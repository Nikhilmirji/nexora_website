import { Link } from 'react-router-dom';

export default function NotFound({ reason = 'The link may be old, or the page is not published yet.', to = '/events', label = 'See events' }) {
  return (
    <div className="grid min-h-svh place-items-center px-6 text-center">
      <div>
        <p className="font-mono text-7xl font-bold text-primary">404</p>
        <h1 className="mt-4 text-2xl font-bold text-white">There is no page here</h1>
        <p className="mt-2 text-text-secondary">{reason}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn btn-primary">Go home</Link>
          <Link to={to} className="btn btn-ghost">{label}</Link>
        </div>
      </div>
    </div>
  );
}
