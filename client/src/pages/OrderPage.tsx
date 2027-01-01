import { useState, useEffect, useRef, useMemo } from 'react';
import Navigation from '@/components/Navigation';
import SEOHead from '@/components/SEOHead';
import { useCart } from '@/contexts/CartContext';
import { Modifier, generateCartLineId } from '@/services/squareService';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { thumb, thumbSet } from '@/lib/thumb';
import { formatModifierListName, formatModifierName } from '@/lib/formatMenuText';
import { useMenu, MenuItem, MenuModifierList as ModifierList } from '@/hooks/useMenu';
import { Search, X, ShoppingBag, Plus, Flame } from 'lucide-react';

interface CategoryInfo {
  name: string;
  description?: string;
}

// Category key = lowercase, single spaces, no commas (Square names have stray spaces and commas).
const catKey = (name: string) => (name || 'menu items').toLowerCase().replace(/,/g, '').replace(/\s+/g, ' ').trim();

// Display info and order. Anything Square has that is not listed here still shows, after these.
const categoryConfig: Record<string, CategoryInfo> = {
  'starters & shareable': { name: 'Starters & Shareable', description: 'Perfect for sharing or starting your meal' },
  'award-winning pancakes': { name: 'Pancakes', description: 'Sweet and savory stacks' },
  'eggs': { name: 'Eggs' },
  'sandwiches buns & bread': { name: 'Sandwiches, Buns & Bread', description: 'Hearty sandwiches, burgers and French toast' },
  'specials': { name: 'Specials' },
  'sides': { name: 'Sides' },
  'dessert': { name: 'Dessert' },
  'hot & cold n/a bev': { name: 'Coffee & Drinks', description: 'Coffee, tea, juice and soft drinks' },
  'virgin cocktails': { name: 'Virgin Cocktails' },
  'cocktails': { name: 'Cocktails', description: 'Unique sake-based cocktails and classic favorites' },
  'pilsner lager & misc': { name: 'Pilsner, Lager & More' },
  'ipa': { name: 'IPA' },
  'ale': { name: 'Ales' },
  'porter & stout': { name: 'Porter & Stout' },
  'wit weiss & wheat': { name: 'Wheat Beers' },
  'sparkling & white wine': { name: 'Sparkling & White Wine' },
  'red wine': { name: 'Red Wine' },
  'soda & water': { name: 'Soda & Water' },
  'items': { name: 'More' },
  'menu items': { name: 'More' },
};
const CATEGORY_ORDER = Object.keys(categoryConfig);

// Retired Jealous Burger evening categories still exist in Square; never show them.
const HIDDEN_CATEGORIES = new Set(['apps', 'burgers', 'fries']);

const POPULAR_KEY = '__popular';
const siteNavHeight = () => 68;

const money = (n: number) => `$${n.toFixed(2)}`;

export default function OrderPage() {
  const { addItem, state: cartState, itemCount, setCartOpen } = useCart();
  const { items: menuItems, popular, upsells, isLoading, error } = useMenu();
  const [activeCategory, setActiveCategory] = useState<string>('');
  const [query, setQuery] = useState('');
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const chipRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const jumpingRef = useRef(false);
  const barRef = useRef<HTMLDivElement>(null);
  const navOffset = () => siteNavHeight() + (barRef.current?.offsetHeight || 100);

  // Customization dialog state
  const [customizeItem, setCustomizeItem] = useState<MenuItem | null>(null);
  const [selectedModifiers, setSelectedModifiers] = useState<Modifier[]>([]);
  const [specialInstructions, setSpecialInstructions] = useState('');
  // "Added" prompt with one-tap add-ons
  const [justAdded, setJustAdded] = useState<MenuItem | null>(null);
  const promptTimer = useRef<ReturnType<typeof setTimeout>>();

  const q = query.trim().toLowerCase();
  const visibleItems = useMemo(
    () => menuItems.filter(i => !HIDDEN_CATEGORIES.has(catKey(i.category)) &&
      (!q || `${i.name} ${i.description} ${i.category}`.toLowerCase().includes(q))),
    [menuItems, q]
  );

  const categorizedItems = useMemo(() => {
    const acc: Record<string, MenuItem[]> = {};
    for (const item of visibleItems) (acc[catKey(item.category)] ||= []).push(item);
    return acc;
  }, [visibleItems]);

  // "items" and "menu items" both display as "More": merge them
  if (categorizedItems['items']) {
    categorizedItems['menu items'] = [...(categorizedItems['menu items'] || []), ...categorizedItems['items']];
    delete categorizedItems['items'];
  }

  const activeCategories = useMemo(() => {
    const keys = Object.keys(categorizedItems).filter(k => categorizedItems[k].length > 0);
    return [
      ...CATEGORY_ORDER.filter(k => keys.includes(k)),
      ...keys.filter(k => !CATEGORY_ORDER.includes(k)),
    ];
  }, [categorizedItems]);

  const popularVisible = !q ? popular.filter(p => visibleItems.some(v => v.id === p.id)) : [];
  const navKeys = [...(popularVisible.length ? [POPULAR_KEY] : []), ...activeCategories];

  const displayName = (key: string, fallback?: string) => {
    if (key === POPULAR_KEY) return 'Popular';
    return categoryConfig[key]?.name || (fallback || key).replace(/\s+/g, ' ').replace(/^./, c => c.toUpperCase());
  };

  // Scroll spy: active chip follows the section under the sticky bar
  useEffect(() => {
    const onScroll = () => {
      if (jumpingRef.current) return;
      let current = navKeys[0] || '';
      for (const key of navKeys) {
        const el = sectionRefs.current[key];
        if (el && el.getBoundingClientRect().top - navOffset() - 24 <= 0) current = key;
      }
      setActiveCategory(prev => (prev === current ? prev : current));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [navKeys.join('|')]);

  // Keep the active chip visible in the horizontal bar
  useEffect(() => {
    const chip = chipRefs.current[activeCategory];
    const row = chip?.parentElement;
    if (chip && row) row.scrollTo({ left: chip.offsetLeft - row.clientWidth / 2 + chip.clientWidth / 2, behavior: 'smooth' });
  }, [activeCategory]);

  const scrollToCategory = (key: string) => {
    const el = sectionRefs.current[key];
    if (!el) return;
    jumpingRef.current = true;
    setActiveCategory(key);
    const top = el.getBoundingClientRect().top + window.scrollY - navOffset() - 8;
    window.scrollTo({ top, behavior: 'smooth' });
    setTimeout(() => { jumpingRef.current = false; }, 700);
  };

  const showAddedPrompt = (item: MenuItem) => {
    setJustAdded(item);
    clearTimeout(promptTimer.current);
    promptTimer.current = setTimeout(() => setJustAdded(null), 9000);
  };

  const quickAdd = (item: MenuItem) => {
    addItem({ id: item.id, name: item.name, price: item.price, cartLineId: String(item.id) });
  };

  const handleAddToCart = (item: MenuItem) => {
    if (item.modifierLists && item.modifierLists.length > 0) {
      setCustomizeItem(item);
      setSelectedModifiers([]);
      setSpecialInstructions('');
    } else {
      quickAdd(item);
      showAddedPrompt(item);
    }
  };

  const handleConfirmCustomization = () => {
    if (!customizeItem) return;
    const cartLineId = generateCartLineId(customizeItem.id, selectedModifiers);
    addItem({
      id: customizeItem.id,
      name: customizeItem.name,
      price: customizeItem.price,
      cartLineId,
      modifiers: selectedModifiers.length > 0 ? selectedModifiers : undefined,
      specialInstructions: specialInstructions.trim() || undefined,
    });
    showAddedPrompt(customizeItem);
    setCustomizeItem(null);
  };

  const handleModifierToggle = (modList: ModifierList, mod: Modifier, checked: boolean) => {
    if (modList.selectionType === 'SINGLE') {
      setSelectedModifiers(prev => [
        ...prev.filter(m => !modList.modifiers.some(lm => lm.id === m.id)),
        ...(checked ? [mod] : [])
      ]);
    } else {
      setSelectedModifiers(prev => checked ? [...prev, mod] : prev.filter(m => m.id !== mod.id));
    }
  };

  const getTotalWithModifiers = () => {
    if (!customizeItem) return 0;
    return customizeItem.price + selectedModifiers.reduce((sum, m) => sum + m.price, 0);
  };

  // A "+ Add" on a menu page for a dish that needs a choice lands here as /order?item=ID: open its options.
  useEffect(() => {
    const url = new URL(window.location.href);
    const item = menuItems.find(i => i.id === url.searchParams.get('item'));
    if (!item) return;
    url.searchParams.delete('item');
    window.history.replaceState(window.history.state, '', url);
    handleAddToCart(item);
  }, [menuItems]);

  // Add-on suggestions: not already in the cart, and not the item just added
  const inCartIds = new Set(cartState.items.map(i => String(i.id)));
  const suggestFor = (exclude?: string, limit = 3) =>
    upsells.filter(u => u.inStock && !inCartIds.has(u.id) && u.id !== exclude).slice(0, limit);

  // eager: the first cards on screen load right away, everything else stays lazy
  const renderCard = (item: MenuItem, index: number, eager = false) => (
    <div key={item.id} className="jf-card group flex overflow-hidden sm:flex-col-reverse sm:justify-end" data-testid="menu-item">
      <button
        type="button"
        onClick={() => handleAddToCart(item)}
        className="flex min-w-0 flex-1 flex-col rounded-[22px] p-4 text-left sm:p-5"
        disabled={!item.inStock}
      >
        <h3 className="text-base font-semibold leading-snug text-foreground sm:text-[1.08rem]">{item.name}</h3>
        {item.description && (
          <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
        )}
        <span className="jf-price mt-auto pt-3 text-2xl font-semibold text-foreground">{money(item.price)}</span>
      </button>
      <div className={`relative flex-shrink-0 self-stretch ${item.imageUrl ? 'min-h-[8.5rem] w-32 p-2 sm:aspect-[4/3] sm:w-full' : 'w-16 sm:h-16 sm:w-full'}`}>
        {item.imageUrl && (
          <div className="relative h-full w-full overflow-hidden rounded-2xl bg-muted">
            <img
              src={thumb(item.imageUrl, 240)}
              srcSet={thumbSet(item.imageUrl)}
              sizes="(min-width: 1024px) 330px, (min-width: 640px) 45vw, 112px"
              alt={item.name}
              width={480}
              height={360}
              className="absolute inset-0 h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-1000 motion-safe:group-hover:scale-105"
              loading={eager && index < 3 ? 'eager' : 'lazy'}
              {...(eager && index === 0 ? { fetchpriority: 'high' } : {})}
            />
          </div>
        )}
        <button
          type="button"
          onClick={() => handleAddToCart(item)}
          disabled={!item.inStock}
          aria-label={`Add ${item.name} to cart`}
          className={`absolute bottom-3.5 right-3.5 grid h-11 w-11 place-items-center rounded-full shadow-md ${
            item.inStock ? 'bg-foreground text-background active:scale-95' : 'bg-muted text-muted-foreground'
          }`}
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      <SEOHead title="Order Online | Jealous Fork" />

      <div className="min-h-screen bg-background pb-24">
        <Navigation />

        <main>
        <section className="mx-auto max-w-[1480px] px-5 pb-5 pt-[96px] sm:pt-[124px] lg:px-[72px]">
          <h1 className="text-[clamp(3.3rem,12.6vw,8.5rem)] leading-[0.9]">Order <span className="text-muted-foreground">Online</span></h1>
          <p className="mt-4 max-w-[52ch] text-base text-muted-foreground sm:text-lg">Pickup in 15-20 min. Delivery available. Live from our kitchen.</p>
        </section>

        {/* Sticky search + category bar */}
        <div ref={barRef} className="sticky top-[68px] z-40 border-y border-foreground/10 bg-background/95 backdrop-blur-xl" data-testid="menu-bar">
          <div className="mx-auto max-w-[1480px] px-3 pt-3 sm:px-6 lg:px-[72px]">
            <div className="relative sm:max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search the menu"
                aria-label="Search the menu"
                className="h-11 w-full rounded-full bg-white pl-11 pr-11 text-base placeholder:text-muted-foreground"
              />
              {query && (
                <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-muted-foreground">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <div className="relative flex min-h-[64px] gap-2 overflow-x-auto overflow-y-hidden py-3 scrollbar-hide">
              {navKeys.map((key) => (
                <button
                  key={key}
                  ref={(el) => (chipRefs.current[key] = el)}
                  onClick={() => scrollToCategory(key)}
                  aria-current={activeCategory === key ? 'true' : undefined}
                  className={`h-10 flex-shrink-0 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors ${
                    activeCategory === key ? 'bg-foreground text-background' : 'bg-muted text-foreground hover:bg-foreground hover:text-background'
                  }`}
                >
                  {key === POPULAR_KEY && <Flame className="inline h-3.5 w-3.5 mr-1 -mt-0.5" />}
                  {displayName(key)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <section className="min-h-screen py-6 sm:py-10">
          <div className="mx-auto max-w-[1480px] px-3 sm:px-6 lg:px-[72px]">
            {isLoading && (
              <div role="status" className="grid grid-cols-1 gap-3 pt-14 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                <span className="sr-only">Loading menu...</span>
                {Array.from({ length: 8 }, (_, i) => <div key={i} className="h-36 rounded-[22px] bg-muted sm:h-80" />)}
              </div>
            )}

            {error && (
              <div className="text-center py-12">
                <p className="text-destructive">Failed to load menu. Please try again.</p>
              </div>
            )}

            {!isLoading && !error && (
              <div className="space-y-12 sm:space-y-20">
                {popularVisible.length > 0 && (
                  <section ref={(el) => (sectionRefs.current[POPULAR_KEY] = el)} id="category-popular" className="scroll-mt-44">
                    <h2 className="text-4xl leading-none sm:text-6xl">Popular</h2>
                    <p className="mt-2 text-sm text-muted-foreground sm:text-base">What guests order most</p>
                    <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3 xl:grid-cols-4">
                      {popularVisible.map((item, i) => renderCard(item, i, true))}
                    </div>
                  </section>
                )}

                {activeCategories.map((category) => (
                  <section
                    key={category}
                    ref={(el) => (sectionRefs.current[category] = el)}
                    id={`category-${category}`}
                    className="scroll-mt-44"
                  >
                    <h2 className="text-4xl leading-none sm:text-6xl">{displayName(category, categorizedItems[category]?.[0]?.category)}</h2>
                    {categoryConfig[category]?.description && (
                      <p className="mt-2 text-sm text-muted-foreground sm:text-base">{categoryConfig[category].description}</p>
                    )}
                    <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4 lg:grid-cols-3 xl:grid-cols-4">
                      {categorizedItems[category]?.map((item, i) => renderCard(item, i))}
                    </div>
                  </section>
                ))}
              </div>
            )}

            {!isLoading && !error && activeCategories.length === 0 && (
              <div className="text-center py-12">
                <p className="text-lg text-foreground">{q ? `No items match "${query}".` : 'No menu items available at this time.'}</p>
                {q && <button onClick={() => setQuery('')} className="mt-3 h-11 rounded-full bg-muted px-5 text-sm font-semibold">Clear search</button>}
              </div>
            )}
          </div>
        </section>

        {/* Operating Hours Footer */}
        <section className="mx-3 mb-6 rounded-[22px] bg-foreground py-10 text-[#efe6d6] sm:mx-6 sm:py-16">
          <div className="mx-auto max-w-3xl px-5 text-center">
            <h2 className="mb-8 text-4xl leading-none sm:text-6xl">Operating Hours</h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8">
              <div className="p-2">
                <h3 className="mb-2 text-base font-semibold text-white sm:text-lg">Jealous Fork</h3>
                <p className="text-sm sm:text-base">Tuesday - Sunday</p>
                <p className="text-sm sm:text-base">Tue-Thu 9:00 AM - 2:00 PM</p>
                <p className="text-sm sm:text-base">Fri-Sun 9:00 AM - 3:00 PM</p>
                <p className="mt-2 text-xs text-[#b9ae9b] sm:text-sm">Artisan Pancakes & Breakfast</p>
              </div>
              <div className="p-2">
                <h3 className="mb-2 text-base font-semibold text-white sm:text-lg">Beverages</h3>
                <p className="text-sm sm:text-base">Tuesday - Sunday</p>
                <p className="text-sm sm:text-base">During operating hours</p>
                <p className="mt-2 text-xs text-[#b9ae9b] sm:text-sm">Cocktails, Coffee & More</p>
              </div>
            </div>
            <p className="mt-8 inline-block rounded-full bg-[#efe6d6] px-5 py-2 text-sm font-semibold text-foreground">
              CLOSED MONDAYS
            </p>
          </div>
        </section>
        </main>
      </div>

      {/* Added prompt with one-tap add-ons */}
      {justAdded && (
        <div className="fixed left-0 right-0 bottom-20 z-40 px-3 sm:px-6 pointer-events-none" data-testid="added-prompt">
          <div className="pointer-events-auto mx-auto max-w-xl rounded-[22px] border border-foreground/10 bg-white p-4 shadow-xl">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-sm font-semibold text-foreground">Added {justAdded.name}</p>
              <button onClick={() => setJustAdded(null)} aria-label="Dismiss" className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-full text-muted-foreground"><X className="h-4 w-4" /></button>
            </div>
            {suggestFor(justAdded.id).length > 0 && (
              <>
                <p className="mb-2 mt-1 text-xs text-muted-foreground">Add a drink or side?</p>
                <div className="flex gap-2 overflow-x-auto scrollbar-hide">
                  {suggestFor(justAdded.id).map(u => (
                    <button
                      key={u.id}
                      onClick={() => { quickAdd(u); showAddedPrompt(u); }}
                      className="flex h-10 flex-shrink-0 items-center gap-2 rounded-full bg-muted pl-4 pr-3 text-sm"
                    >
                      <span className="font-medium">{u.name}</span>
                      <span className="jf-price text-base">{money(u.price)}</span>
                      <Plus className="h-4 w-4" />
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Cart bar: item count + subtotal */}
      {itemCount > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]" data-testid="cart-bar">
          <button
            onClick={() => setCartOpen(true)}
            className="mx-auto flex h-[58px] w-full max-w-xl items-center justify-between rounded-full bg-foreground px-6 font-semibold text-background shadow-[0_10px_40px_rgba(0,0,0,0.22)]"
          >
            <span className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5" />
              View cart ({itemCount})
            </span>
            <span className="jf-price text-2xl">{money(cartState.subtotal)}</span>
          </button>
        </div>
      )}

      {/* Item Customization Dialog */}
      <Dialog open={!!customizeItem} onOpenChange={(open) => !open && setCustomizeItem(null)}>
        <DialogContent className="max-h-[85vh] w-[calc(100%-20px)] max-w-md overflow-y-auto rounded-[22px] bg-white sm:rounded-[22px]">
          <DialogHeader>
            <DialogTitle className="pr-6 font-serif text-3xl leading-none">{customizeItem?.name}</DialogTitle>
            <DialogDescription>
              ${customizeItem?.price.toFixed(2)} - Customize your order
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {customizeItem?.imageUrl && (
              <img src={thumb(customizeItem.imageUrl, 720)} alt={customizeItem.name} className="h-48 w-full rounded-2xl object-cover" />
            )}
            {customizeItem?.description && <p className="text-sm text-muted-foreground">{customizeItem.description}</p>}

            {/* Modifier Lists */}
            {customizeItem?.modifierLists?.map((modList) => (
              <div key={modList.id} className="space-y-3">
                <h4 className="text-sm font-semibold text-foreground">
                  {formatModifierListName(modList.name)}
                  {modList.selectionType === 'SINGLE' && (
                    <span className="ml-2 font-normal text-muted-foreground">(Choose one)</span>
                  )}
                </h4>
                <div className="space-y-2">
                  {modList.modifiers.map((mod) => (
                    <label
                      key={mod.id}
                      className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-[14px] p-2 hover:bg-background"
                    >
                      <Checkbox
                        checked={selectedModifiers.some(m => m.id === mod.id)}
                        onCheckedChange={(checked) =>
                          handleModifierToggle(modList, mod, !!checked)
                        }
                      />
                      <span className="flex-1 text-sm">{formatModifierName(mod.name)}</span>
                      {mod.price > 0 && (
                        <span className="text-sm text-muted-foreground">+${mod.price.toFixed(2)}</span>
                      )}
                    </label>
                  ))}
                </div>
              </div>
            ))}

            {/* Special Instructions */}
            <div className="space-y-2">
              <Label htmlFor="special-instructions" className="text-sm font-medium">
                Special Instructions (optional)
              </Label>
              <Textarea
                id="special-instructions"
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                placeholder="e.g., No onions, extra sauce..."
                rows={2}
                maxLength={200}
                className="resize-none rounded-[14px] text-base"
              />
              <p className="text-xs text-muted-foreground">{specialInstructions.length}/200</p>
            </div>
          </div>

          {customizeItem && suggestFor(customizeItem.id).length > 0 && (
            <div className="rounded-2xl bg-background p-4" data-testid="modal-upsell">
              <p className="mb-2 text-sm font-semibold text-foreground">Add a drink or side?</p>
              <div className="flex flex-wrap gap-2">
                {suggestFor(customizeItem.id).map(u => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => quickAdd(u)}
                    className="flex h-10 items-center gap-2 rounded-full bg-muted pl-4 pr-3 text-sm"
                  >
                    <span className="font-medium">{u.name}</span>
                    <span className="jf-price text-base">{money(u.price)}</span>
                    <Plus className="h-4 w-4" />
                  </button>
                ))}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button onClick={handleConfirmCustomization} className="jf-pill w-full">
              Add to Cart - {money(getTotalWithModifiers())}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
