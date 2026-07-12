import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-32 text-center" data-testid="not-found-page">
      <span className="font-serif text-6xl text-fm-accent">404</span>
      <h1 className="font-serif text-2xl mt-4">Page not found</h1>
      <p className="text-fm-muted mt-2">The page you are looking for does not exist or has been moved.</p>
      <Link to="/" data-testid="not-found-home-link" className="inline-block mt-8 bg-fm-ink text-white font-semibold px-6 py-3 hover:bg-fm-accent">Return Home</Link>
    </div>
  );
}
