import { useLocation } from 'wouter';
import ShoppingCart from './ShoppingCart';

// Matches the server-rendered header. Plain links, because those pages are not part of this app.
export default function Navigation() {
  const [, setLocation] = useLocation();
  return (
    <header className="fixed inset-x-0 top-0 z-50 h-[68px] border-b border-foreground/10 bg-background/90 backdrop-blur-xl">
      <div className="mx-auto flex h-full max-w-[1480px] items-center justify-between gap-4 px-5 lg:px-[72px]">
        <a href="/">
          <img src="/img/jf/logo-ink.webp" alt="Jealous Fork home" width={39} height={52} className="h-[52px] w-auto" />
        </a>
        <nav aria-label="Main" className="flex items-center gap-1 text-[0.94rem] font-semibold">
          <a href="/full-menu" className="rounded-full px-4 py-2.5 hover:bg-muted">Menu</a>
          <a href="/visit" className="rounded-full px-4 py-2.5 hover:bg-muted">Visit</a>
          <ShoppingCart onCheckout={() => setLocation('/checkout')} />
        </nav>
      </div>
    </header>
  );
}
