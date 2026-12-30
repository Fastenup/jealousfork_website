import { useCart } from '@/contexts/CartContext';
import { useMenu } from '@/hooks/useMenu';
import { Plus } from 'lucide-react';
import { thumb } from '@/lib/thumb';

interface Props {
  title?: string;
  limit?: number;
  className?: string;
}

// One-tap add-ons (drinks, sides, desserts) not already in the cart. Never blocks checkout.
export default function CompleteYourMeal({ title = 'Complete your meal', limit = 4, className = '' }: Props) {
  const { state, addItem } = useCart();
  const { upsells } = useMenu();
  const inCart = new Set(state.items.map(i => String(i.id)));
  const picks = upsells.filter(u => u.inStock && !inCart.has(u.id)).slice(0, limit);
  if (state.items.length === 0 || picks.length === 0) return null;

  return (
    <div className={`rounded-2xl bg-muted p-3 ${className}`} data-testid="complete-your-meal">
      <p className="mb-2 text-sm font-semibold text-foreground">{title}</p>
      <div className="space-y-2">
        {picks.map(item => (
          <div key={item.id} className="flex items-center gap-3">
            {item.imageUrl && (
              <img src={thumb(item.imageUrl, 240)} alt="" className="h-12 w-12 flex-shrink-0 rounded-[14px] object-cover" loading="lazy" />
            )}
            <div className="flex-1 min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{item.name}</p>
              <p className="jf-price mt-1 text-base">${item.price.toFixed(2)}</p>
            </div>
            <button
              type="button"
              aria-label={`Add ${item.name}`}
              onClick={() => addItem({ id: item.id, name: item.name, price: item.price, cartLineId: String(item.id) })}
              className="grid h-10 w-10 flex-shrink-0 place-items-center rounded-full bg-foreground text-background active:scale-95"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
