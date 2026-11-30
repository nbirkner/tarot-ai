import type { Metadata } from 'next';
import { AppLink } from '../components/BasePath';

export const metadata: Metadata = { title: 'Page Not Found' };

export default function NotFound() {
  return (
    <main className="page">
      <h1>This card isn&apos;t in the deck.</h1>

      <div className="prose">
        <p>The page you asked for doesn&apos;t exist. The oracle checked twice.</p>
      </div>

      <div>
        <AppLink href="/reading" className="btn-primary">
          Begin Your Reading
        </AppLink>
      </div>
      <AppLink href="/" className="link-quiet">
        Back to Tarot AI
      </AppLink>
    </main>
  );
}
