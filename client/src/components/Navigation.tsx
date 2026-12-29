import { useLocation } from 'wouter';
import ShoppingCart from './ShoppingCart';

// Matches the server-rendered header. Plain links, because those pages are not part of this app.
export default function Navigation() {
  const [, setLocation] = useLocation();
  return (
    <header className="fixed inset-x-0 top-0 z-50 h-[68px] border-b border-border bg-background">
      <div className="mx-auto flex h-full max-w-[1320px] items-center justify-between gap-4 px-5 lg:px-16">
        <a href="/">
          <img src="/img/jf/logo-ink.webp" alt="Jealous Fork home" width={39} height={52} className="h-[52px] w-auto" />
        </a>
        <nav aria-label="Main" className="flex items-center gap-5 text-xs font-semibold uppercase tracking-[0.14em] lg:gap-7">
          <a href="/full-menu">Menu</a>
          <a href="/visit">Visit</a>
          <ShoppingCart onCheckout={() => setLocation('/checkout')} />
        </nav>
      </div>
    </header>
  );
}
