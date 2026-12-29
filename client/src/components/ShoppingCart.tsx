import { KianPointsLine } from "@/components/KianPointsLine";
import { useCart } from '@/contexts/CartContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Badge } from '@/components/ui/badge';
import CompleteYourMeal from '@/components/CompleteYourMeal';
import { Minus, Plus, ShoppingCart as CartIcon, Trash2, X } from 'lucide-react';

interface ShoppingCartProps {
  onCheckout?: () => void;
}

export default function ShoppingCart({ onCheckout }: ShoppingCartProps) {
  const { state, updateQuantity, removeItem, toggleCart, setCartOpen, itemCount } = useCart();

  return (
    <Sheet open={state.isOpen} onOpenChange={setCartOpen}>
      <SheetTrigger asChild>
        <Button className="relative h-11 w-11 rounded-full p-0" aria-label={`Open cart, ${itemCount} items`}>
          <CartIcon className="h-4 w-4" />
          {itemCount > 0 && (
            <Badge className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center border-2 border-background bg-foreground p-0 text-xs text-background">
              {itemCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      
      <SheetContent aria-describedby={undefined} className="flex h-[100dvh] w-full flex-col gap-0 p-4 sm:max-w-lg sm:rounded-l-[22px] sm:p-6 [&>button]:right-3 [&>button]:top-3 [&>button]:grid [&>button]:h-10 [&>button]:w-10 [&>button]:place-items-center [&>button]:rounded-full [&>button]:bg-muted [&>button]:opacity-100">
        <SheetHeader>
          <SheetTitle className="pr-12 text-left font-serif text-3xl leading-none">
            Your Order ({itemCount} items)
          </SheetTitle>
        </SheetHeader>
        
        <div className="mt-5 flex min-h-0 flex-1 flex-col">
          {state.items.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-center">
              <div>
                <span className="jf-icon mx-auto mb-4 h-16 w-16"><CartIcon className="h-6 w-6" /></span>
                <p className="font-semibold text-foreground">Your cart is empty</p>
                <p className="mt-2 text-sm text-muted-foreground">Add some delicious items to get started!</p>
              </div>
            </div>
          ) : (
            <>
              <div className="min-h-0 flex-1 space-y-3 overflow-y-auto pb-4">
                {state.items.map((item) => {
                  // Calculate item total including modifier prices
                  const modifierTotal = (item.modifiers || []).reduce((sum, m) => sum + m.price, 0);
                  const itemUnitPrice = item.price + modifierTotal;
                  const cartLineKey = item.cartLineId || String(item.id);

                  return (
                    <Card key={cartLineKey} className="jf-card p-4">
                      <div className="flex flex-wrap items-start gap-3">
                        <div className="min-w-[9rem] flex-1">
                          <h4 className="font-medium">{item.name}</h4>
                          {/* Show selected modifiers */}
                          {item.modifiers && item.modifiers.length > 0 && (
                            <div className="mt-1 text-xs text-muted-foreground">
                              {item.modifiers.map(m => (
                                <span key={m.id} className="block">
                                  + {m.name}{m.price > 0 ? ` ($${m.price.toFixed(2)})` : ''}
                                </span>
                              ))}
                            </div>
                          )}
                          {/* Show special instructions */}
                          {item.specialInstructions && (
                            <p className="mt-1 text-xs italic text-muted-foreground">
                              Note: {item.specialInstructions}
                            </p>
                          )}
                          <p className="mt-1 text-sm text-muted-foreground">${itemUnitPrice.toFixed(2)} each</p>
                        </div>

                        <div className="ml-auto flex items-center gap-1 rounded-full bg-muted p-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Decrease ${item.name}`}
                            onClick={() => updateQuantity(cartLineKey, item.quantity - 1)}
                            className="h-9 w-9 rounded-full bg-white p-0"
                          >
                            <Minus className="h-3 w-3" />
                          </Button>

                          <span className="w-7 text-center text-sm font-medium">
                            {item.quantity}
                          </span>

                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Increase ${item.name}`}
                            onClick={() => updateQuantity(cartLineKey, item.quantity + 1)}
                            className="h-9 w-9 rounded-full bg-white p-0"
                          >
                            <Plus className="h-3 w-3" />
                          </Button>

                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeItem(cartLineKey)}
                            aria-label={`Remove ${item.name}`}
                            className="h-9 w-9 rounded-full p-0 text-foreground hover:bg-foreground hover:text-background"
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t pt-3">
                        <span className="text-sm text-muted-foreground">Subtotal:</span>
                        <span className="jf-price text-xl">${(itemUnitPrice * item.quantity).toFixed(2)}</span>
                      </div>
                    </Card>
                  );
                })}
              </div>
              
              <CompleteYourMeal className="mb-3 max-h-[24vh] flex-shrink-0 overflow-y-auto" limit={3} />

              <div className="flex-shrink-0 space-y-2 border-t pt-3">
                <div className="flex justify-between text-sm">
                  <span>Subtotal:</span>
                  <span>${state.subtotal.toFixed(2)}</span>
                </div>
                
                <div className="flex justify-between text-sm">
                  <span>Tax (7.5%):</span>
                  <span>${state.tax.toFixed(2)}</span>
                </div>
                
                {state.deliveryFee > 0 && (
                  <div className="flex justify-between text-sm">
                    <span>Delivery Fee:</span>
                    <span>${state.deliveryFee.toFixed(2)}</span>
                  </div>
                )}
                
                <div className="flex items-baseline justify-between border-t pt-2 text-lg font-semibold">
                  <span>Total:</span>
                  <span className="jf-price text-3xl">${state.total.toFixed(2)}</span>
                </div>
                  <KianPointsLine context="cart" />
                
                <Button 
                  className="jf-pill mt-3 w-full"
                  size="lg"
                  onClick={() => {
                    setCartOpen(false);
                    onCheckout?.();
                  }}
                  disabled={state.items.length === 0}
                >
                  Proceed to Checkout
                </Button>
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}