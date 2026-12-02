import { useCart } from '@/contexts/CartContext';
import { useMenu } from '@/hooks/useMenu';
import { Plus } from 'lucide-react';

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
    <div className={`rounded-xl border border-amber-200 bg-amber-50/60 p-3 ${className}`} data-testid="complete-your-meal">
      <p className="text-sm font-semibold text-gray-900 mb-2">{title}</p>
      <div className="space-y-2">
        {picks.map(item => (
          <div key={item.id} className="flex items-center gap-3">
            {item.imageUrl && (
              <img src={item.imageUrl} alt="" className="h-10 w-10 rounded-md object-cover flex-shrink-0" loading="lazy" />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{item.name}</p>
              <p className="text-xs text-gray-600">${item.price.toFixed(2)}</p>
            </div>
            <button
              type="button"
              aria-label={`Add ${item.name}`}
              onClick={() => addItem({ id: item.id, name: item.name, price: item.price, cartLineId: String(item.id) })}
              className="flex-shrink-0 h-9 w-9 rounded-full bg-gray-900 text-white flex items-center justify-center hover:bg-gray-800 active:bg-gray-700"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
