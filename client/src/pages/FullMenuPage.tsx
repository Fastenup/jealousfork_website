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
  'award-winning pancakes': { name: 'Award-Winning Pancakes', description: 'Our signature pancakes that made us famous' },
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
const siteNavHeight = () => (typeof window !== 'undefined' && window.innerWidth >= 1024 ? 80 : 64);

const money = (n: number) => `$${n.toFixed(2)}`;

export default function FullMenuPage() {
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

  // Add-on suggestions: not already in the cart, and not the item just added
  const inCartIds = new Set(cartState.items.map(i => String(i.id)));
  const suggestFor = (exclude?: string, limit = 3) =>
    upsells.filter(u => u.inStock && !inCartIds.has(u.id) && u.id !== exclude).slice(0, limit);

  const renderCard = (item: MenuItem) => (
    <div key={item.id} className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex" data-testid="menu-item">
      <button
        type="button"
        onClick={() => handleAddToCart(item)}
        className="flex-1 min-w-0 p-3 sm:p-4 text-left flex flex-col"
        disabled={!item.inStock}
      >
        <h3 className="text-base font-semibold text-gray-900 leading-snug">{item.name}</h3>
        {item.description && (
          <p className="text-sm text-gray-600 mt-1 line-clamp-2">{item.description}</p>
        )}
        <span className="mt-auto pt-2 text-base font-bold text-green-700">{money(item.price)}</span>
      </button>
      <div className="relative w-28 sm:w-32 flex-shrink-0 self-stretch min-h-[7rem]">
        {item.imageUrl && (
          <img src={item.imageUrl} alt={item.name} className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
        )}
        <button
          type="button"
          onClick={() => handleAddToCart(item)}
          disabled={!item.inStock}
          aria-label={`Add ${item.name} to cart`}
          className={`absolute bottom-2 right-2 h-11 w-11 rounded-full shadow-md flex items-center justify-center ${
            item.inStock ? 'bg-gray-900 text-white hover:bg-gray-800 active:bg-gray-700' : 'bg-gray-200 text-gray-500'
          }`}
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>
    </div>
  );

  return (
    <>
      <SEOHead
        title="Menu — Best Pancakes & Breakfast in Miami | Jealous Fork Kendall"
        description="See our full menu: artisan pancakes from $15, flatbreads, brunch favorites, craft beverages & more. ★4.7 Google. Real-time pricing. Order online for pickup or dine in at Jealous Fork Kendall!"
        canonical="https://www.jealousfork.com/full-menu"
        keywords="Jealous Fork menu, best pancakes Miami menu, breakfast menu Kendall, pancakes near me, artisan pancakes, breakfast Miami, brunch menu Miami"
      />

      <div className="min-h-screen bg-gray-50 pb-24">
        <Navigation />

        <section className="bg-black text-white pt-20 pb-5 sm:pt-24 sm:pb-8">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="text-2xl sm:text-4xl font-bold mb-1">Order Online</h1>
            <p className="text-sm sm:text-base text-gray-300">Pickup in 15-20 min. Delivery available. Live from our kitchen.</p>
          </div>
        </section>

        {/* Sticky search + category bar */}
        <div ref={barRef} className="sticky top-16 lg:top-20 z-40 bg-white border-b shadow-sm" data-testid="menu-bar">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search the menu"
                aria-label="Search the menu"
                className="w-full h-10 pl-9 pr-9 rounded-full bg-gray-100 text-base focus:outline-none focus:ring-2 focus:ring-gray-900"
              />
              {query && (
                <button type="button" onClick={() => setQuery('')} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <div className="relative flex overflow-x-auto overflow-y-hidden scrollbar-hide gap-2 py-2">
              {navKeys.map((key) => (
                <button
                  key={key}
                  ref={(el) => (chipRefs.current[key] = el)}
                  onClick={() => scrollToCategory(key)}
                  className={`flex-shrink-0 px-4 rounded-full text-sm font-medium whitespace-nowrap h-9 transition-colors ${
                    activeCategory === key ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {key === POPULAR_KEY && <Flame className="inline h-3.5 w-3.5 mr-1 -mt-0.5" />}
                  {displayName(key)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <section className="py-5 sm:py-8">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
            {isLoading && (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
                <p className="mt-4 text-gray-600">Loading menu...</p>
              </div>
            )}

            {error && (
              <div className="text-center py-12">
                <p className="text-red-600">Failed to load menu. Please try again.</p>
              </div>
            )}

            {!isLoading && !error && (
              <div className="space-y-8 sm:space-y-10">
                {popularVisible.length > 0 && (
                  <section ref={(el) => (sectionRefs.current[POPULAR_KEY] = el)} id="category-popular" className="scroll-mt-44">
                    <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Popular</h2>
                    <p className="text-gray-600 text-sm mb-3">What guests order most</p>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                      {popularVisible.map(renderCard)}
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
                    <h2 className="text-xl sm:text-2xl font-bold text-gray-900">{displayName(category, categorizedItems[category]?.[0]?.category)}</h2>
                    {categoryConfig[category]?.description && (
                      <p className="text-gray-600 text-sm mb-3">{categoryConfig[category].description}</p>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 mt-3">
                      {categorizedItems[category]?.map(renderCard)}
                    </div>
                  </section>
                ))}
              </div>
            )}

            {!isLoading && !error && activeCategories.length === 0 && (
              <div className="text-center py-12">
                <p className="text-gray-700 text-lg">{q ? `No items match "${query}".` : 'No menu items available at this time.'}</p>
                {q && <button onClick={() => setQuery('')} className="mt-2 text-sm underline text-gray-600">Clear search</button>}
              </div>
            )}
          </div>
        </section>

        {/* Operating Hours Footer */}
        <section className="bg-gray-900 text-white py-8 sm:py-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h3 className="text-xl sm:text-2xl font-bold mb-6 text-center">Operating Hours</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 text-center max-w-3xl mx-auto">
              <div className="p-4">
                <h4 className="text-base sm:text-lg font-semibold text-green-400 mb-2">Jealous Fork</h4>
                <p className="text-gray-300 text-sm sm:text-base">Tuesday - Sunday</p>
                <p className="text-gray-300 text-sm sm:text-base">Tue-Thu 9:00 AM - 2:00 PM</p>
                <p className="text-gray-300 text-sm sm:text-base">Fri-Sun 9:00 AM - 3:00 PM</p>
                <p className="text-xs sm:text-sm text-gray-400 mt-2">Artisan Pancakes & Breakfast</p>
              </div>
              <div className="p-4">
                <h4 className="text-base sm:text-lg font-semibold text-green-400 mb-2">Beverages</h4>
                <p className="text-gray-300 text-sm sm:text-base">Tuesday - Sunday</p>
                <p className="text-gray-300 text-sm sm:text-base">During operating hours</p>
                <p className="text-xs sm:text-sm text-gray-400 mt-2">Cocktails, Coffee & More</p>
              </div>
            </div>
            <p className="text-center text-red-400 mt-6 font-medium text-sm sm:text-base">
              CLOSED MONDAYS
            </p>
          </div>
        </section>
      </div>

      {/* Added prompt with one-tap add-ons */}
      {justAdded && (
        <div className="fixed left-0 right-0 bottom-20 z-40 px-3 sm:px-6 pointer-events-none" data-testid="added-prompt">
          <div className="max-w-xl mx-auto bg-white rounded-xl shadow-xl border border-gray-200 p-3 pointer-events-auto">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-gray-900 truncate">Added {justAdded.name}</p>
              <button onClick={() => setJustAdded(null)} aria-label="Dismiss" className="text-gray-500 p-1"><X className="h-4 w-4" /></button>
            </div>
            {suggestFor(justAdded.id).length > 0 && (
              <>
                <p className="text-xs text-gray-600 mt-1 mb-2">Add a drink or side?</p>
                <div className="flex gap-2 overflow-x-auto scrollbar-hide">
                  {suggestFor(justAdded.id).map(u => (
                    <button
                      key={u.id}
                      onClick={() => { quickAdd(u); showAddedPrompt(u); }}
                      className="flex-shrink-0 flex items-center gap-2 rounded-full bg-gray-100 hover:bg-gray-200 pl-3 pr-2 h-10 text-sm"
                    >
                      <span className="font-medium">{u.name}</span>
                      <span className="text-gray-600">{money(u.price)}</span>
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
        <div className="fixed bottom-0 left-0 right-0 z-40 p-3 bg-white/95 border-t shadow-[0_-4px_12px_rgba(0,0,0,0.08)]" data-testid="cart-bar">
          <button
            onClick={() => setCartOpen(true)}
            className="max-w-xl mx-auto w-full h-12 rounded-xl bg-gray-900 text-white flex items-center justify-between px-4 font-semibold"
          >
            <span className="flex items-center gap-2">
              <ShoppingBag className="h-5 w-5" />
              View cart ({itemCount})
            </span>
            <span>{money(cartState.subtotal)}</span>
          </button>
        </div>
      )}

      <style>{`
        .scrollbar-hide::-webkit-scrollbar { display: none; }
        .scrollbar-hide { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

      {/* Item Customization Dialog */}
      <Dialog open={!!customizeItem} onOpenChange={(open) => !open && setCustomizeItem(null)}>
        <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{customizeItem?.name}</DialogTitle>
            <DialogDescription>
              ${customizeItem?.price.toFixed(2)} - Customize your order
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            {customizeItem?.imageUrl && (
              <img src={customizeItem.imageUrl} alt={customizeItem.name} className="w-full h-40 object-cover rounded-lg" />
            )}
            {customizeItem?.description && <p className="text-sm text-gray-600">{customizeItem.description}</p>}

            {/* Modifier Lists */}
            {customizeItem?.modifierLists?.map((modList) => (
              <div key={modList.id} className="space-y-3">
                <h4 className="font-medium text-sm text-gray-900">
                  {formatModifierListName(modList.name)}
                  {modList.selectionType === 'SINGLE' && (
                    <span className="text-gray-500 font-normal ml-2">(Choose one)</span>
                  )}
                </h4>
                <div className="space-y-2">
                  {modList.modifiers.map((mod) => (
                    <label
                      key={mod.id}
                      className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 cursor-pointer"
                    >
                      <Checkbox
                        checked={selectedModifiers.some(m => m.id === mod.id)}
                        onCheckedChange={(checked) =>
                          handleModifierToggle(modList, mod, !!checked)
                        }
                      />
                      <span className="flex-1 text-sm">{formatModifierName(mod.name)}</span>
                      {mod.price > 0 && (
                        <span className="text-sm text-gray-500">+${mod.price.toFixed(2)}</span>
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
                className="resize-none"
              />
              <p className="text-xs text-gray-400">{specialInstructions.length}/200</p>
            </div>
          </div>

          {customizeItem && suggestFor(customizeItem.id).length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3" data-testid="modal-upsell">
              <p className="text-sm font-semibold text-gray-900 mb-2">Add a drink or side?</p>
              <div className="flex flex-wrap gap-2">
                {suggestFor(customizeItem.id).map(u => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => quickAdd(u)}
                    className="flex items-center gap-2 rounded-full bg-white border border-gray-200 hover:bg-gray-100 pl-3 pr-2 h-9 text-sm"
                  >
                    <span className="font-medium">{u.name}</span>
                    <span className="text-gray-600">{money(u.price)}</span>
                    <Plus className="h-4 w-4" />
                  </button>
                ))}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button onClick={handleConfirmCustomization} className="w-full">
              Add to Cart - {money(getTotalWithModifiers())}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
