import { KianPointsLine } from "@/components/KianPointsLine";
import { useState, useEffect, useRef, useCallback } from 'react';
import { useCart } from '@/contexts/CartContext';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import SquarePaymentBasic from '@/components/SquarePaymentBasic';
import { squareService, OrderRequest } from '@/services/squareService';
import { ArrowLeft, MapPin, Clock, Phone, ShieldCheck, CreditCard, CheckCircle2, AlertTriangle } from 'lucide-react';
import Navigation from '@/components/Navigation';
import SEOHead from '@/components/SEOHead';
import CompleteYourMeal from '@/components/CompleteYourMeal';
import { formatModifierName } from '@/lib/formatMenuText';

type OnlineOrderingStatus = {
  acceptingOrders: boolean;
  reason?: string;
  source?: string;
  checkedAt?: string;
  pausedUntil?: string;
};

export default function CheckoutPage() {
  const { state: cartState, clearCart, setDeliveryFee } = useCart();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [orderType, setOrderType] = useState<'pickup' | 'delivery'>('pickup');
  const [customerInfo, setCustomerInfo] = useState({
    name: '',
    email: '',
    phone: '',
  });
  const [deliveryInfo, setDeliveryInfo] = useState({
    address: '',
    city: 'Miami',
    state: 'FL',
    zipCode: '',
    phone: '',
    deliveryNotes: '',
  });
  const [orderNotes, setOrderNotes] = useState(''); // Order-level notes for both pickup and delivery
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [duplicateOrder, setDuplicateOrder] = useState<any | null>(null);
  const [paymentNotice, setPaymentNotice] = useState<string | null>(null);
  const [paymentKey, setPaymentKey] = useState(0);
  const allowDuplicateRef = useRef(false);
  const [showPayment, setShowPayment] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [clientRequestId, setClientRequestId] = useState('');
  const [onlineOrderingStatus, setOnlineOrderingStatus] = useState<OnlineOrderingStatus | null>(null);
  const [isCheckingOrderingStatus, setIsCheckingOrderingStatus] = useState(true);
  const hasRedirected = useRef(false);

  const createClientRequestId = useCallback(() => (
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  ), []);

  // Square credentials - loaded from environment variables
  const SQUARE_APPLICATION_ID = import.meta.env.VITE_SQUARE_APPLICATION_ID || '';
  const SQUARE_LOCATION_ID = import.meta.env.VITE_SQUARE_LOCATION_ID || '';
  const fulfillmentEstimate = orderType === 'pickup' ? 'Pickup ready in 15 to 20 minutes' : 'Delivery usually arrives in 45 to 60 minutes';
  const currentStep = showPayment ? 2 : 1;
  


  useEffect(() => {
    // Set delivery fee based on order type
    if (orderType === 'delivery') {
      setDeliveryFee(4.99); // $4.99 delivery fee
    } else {
      setDeliveryFee(0);
    }
  }, [orderType]); // Remove setDeliveryFee from deps to prevent infinite loop

  useEffect(() => {
    // Allow time for cart to load, then check if empty
    const timer = setTimeout(() => {
      setIsLoading(false);
      if (cartState.items.length === 0 && !hasRedirected.current) {
        hasRedirected.current = true;
        setLocation('/order');
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [cartState.items.length, setLocation]);

  useEffect(() => {
    let cancelled = false;

    const checkOnlineOrdering = async () => {
      setIsCheckingOrderingStatus(true);
      try {
        const response = await fetch('/api/online-ordering-status', { cache: 'no-store' });
        const status = await response.json();
        if (!cancelled) {
          setOnlineOrderingStatus(status);
          if (!status.acceptingOrders) {
            setShowPayment(false);
          }
        }
      } catch (error) {
        console.error('Unable to check online ordering status:', error);
        if (!cancelled) {
          setOnlineOrderingStatus({
            acceptingOrders: false,
            reason: 'Online ordering is temporarily unavailable. Please call the restaurant to confirm availability.',
            source: 'error',
            checkedAt: new Date().toISOString(),
          });
          setShowPayment(false);
        }
      } finally {
        if (!cancelled) {
          setIsCheckingOrderingStatus(false);
        }
      }
    };

    checkOnlineOrdering();
    const interval = window.setInterval(checkOnlineOrdering, 60000);

    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, []);

  const validateForm = () => {
    if (!customerInfo.name || !customerInfo.email || !customerInfo.phone) {
      toast({
        title: 'Missing Information',
        description: 'Please fill in all customer information fields.',
        variant: 'destructive',
      });
      return false;
    }

    if (orderType === 'delivery') {
      if (!deliveryInfo.address || !deliveryInfo.zipCode) {
        toast({
          title: 'Missing Delivery Information',
          description: 'Please provide delivery address and zip code.',
          variant: 'destructive',
        });
        return false;
      }
    }

    return true;
  };

  const handleContinueToPayment = () => {
    if (isCheckingOrderingStatus) {
      toast({
        title: 'Checking ordering status',
        description: 'Please wait while we confirm online ordering is available.',
      });
      return;
    }

    if (onlineOrderingStatus && !onlineOrderingStatus.acceptingOrders) {
      toast({
        title: 'Online Ordering Closed Today',
        description: onlineOrderingStatus.reason || 'Online ordering is closed today. Please call the restaurant if you need help.',
        variant: 'destructive',
      });
      return;
    }

    if (validateForm()) {
      setClientRequestId(createClientRequestId());
      setShowPayment(true);
    }
  };

  const handlePaymentSuccess = async (paymentToken: string) => {
    setIsSubmitting(true);
    
    try {
      const orderData: OrderRequest = {
        items: cartState.items,
        subtotal: cartState.subtotal,
        tax: cartState.tax,
        deliveryFee: cartState.deliveryFee,
        total: cartState.total,
        customerInfo,
        deliveryInfo: orderType === 'delivery' ? deliveryInfo : undefined,
        orderType,
        paymentToken,
        clientRequestId,
        orderNotes: orderNotes.trim() || undefined,
        allowDuplicate: allowDuplicateRef.current || undefined,
      };

      console.log('Submitting order with payment token:', paymentToken);
      setPaymentNotice(null);
      const response = await squareService.createOrder(orderData);
      try {
        sessionStorage.setItem('jf-last-order', JSON.stringify({ ...response, customerEmail: customerInfo.email, placedAt: new Date().toISOString() }));
      } catch { /* private mode */ }
      allowDuplicateRef.current = false;
      clearCart();
      setLocation(`/order-confirmation/${response.orderId}`);
    } catch (error: any) {
      console.error('Order submission failed:', error?.status, error?.message);
      // Square payment tokens are single-use. Generate a fresh order idempotency key so
      // a second click with a newly tokenized card is not blocked by the failed attempt.
      setClientRequestId(createClientRequestId());
      setPaymentKey(k => k + 1);
      if (error?.status === 409 && error?.data?.existingOrder) {
        setDuplicateOrder(error.data.existingOrder);
        try {
          sessionStorage.setItem('jf-last-order', JSON.stringify({ ...error.data.existingOrder, customerEmail: customerInfo.email }));
        } catch { /* private mode */ }
        return;
      }
      const message = error?.message || 'Your order was not placed. Please call us at (305) 699-1430.';
      setPaymentNotice(message);
      toast({ title: error?.data?.charged === false ? 'Card not charged' : 'Order not confirmed', description: message, variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePaymentError = useCallback((error: string) => {
    setClientRequestId(createClientRequestId());

    toast({
      title: 'Payment Error',
      description: error,
      variant: 'destructive',
    });
  }, [createClientRequestId, toast]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="container mx-auto px-4 py-8 pt-24">
          <div className="flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-foreground mx-auto mb-4"></div>
              <p className="text-muted-foreground">Loading checkout...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (cartState.items.length === 0) {
    return null; // Will redirect via useEffect
  }

  return (
    <div className="min-h-screen bg-background">
      <SEOHead title="Checkout | Jealous Fork" />
      
      <Navigation />
      
      <main className="mx-auto max-w-[1240px] px-3 pb-12 pt-[92px] sm:px-6 sm:pt-[108px]">
        <div className="mb-6">
          <Button
            variant="secondary"
            onClick={() => setLocation('/order')}
            className="mb-5 h-11 rounded-full px-5 font-semibold"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Menu
          </Button>
          <h1 className="text-[clamp(3.3rem,12vw,7rem)] leading-[0.9]">Checkout</h1>
          <p className="mt-3 max-w-[52ch] text-muted-foreground">{fulfillmentEstimate}. Secure checkout with order confirmation by email.</p>
          <ol className="mt-6 grid max-w-xl grid-cols-3 gap-1 rounded-full bg-muted p-1.5 text-[0.8rem] sm:text-sm">
            {[
              { step: 1, label: 'Info' },
              { step: 2, label: 'Payment' },
              { step: 3, label: 'Confirmation' },
            ].map((item) => (
              <li
                key={item.step}
                aria-current={item.step === currentStep ? 'step' : undefined}
                className={`whitespace-nowrap rounded-full px-1 py-2.5 text-center font-semibold ${
                  item.step <= currentStep ? 'bg-foreground text-background' : 'text-muted-foreground'
                }`}
              >
                {item.step}. {item.label}
              </li>
            ))}
          </ol>
        </div>

        {onlineOrderingStatus && !onlineOrderingStatus.acceptingOrders && (
          <Card role="status" className="mb-4 rounded-[22px] border-0 bg-foreground text-[#efe6d6] shadow-none" data-testid="closed-notice">
            <CardContent className="p-5 sm:p-6">
              <div className="flex items-start gap-3">
                <span className="jf-icon bg-[#efe6d6] text-foreground"><AlertTriangle className="h-5 w-5" /></span>
                <div>
                  <p className="font-serif text-2xl leading-none text-white sm:text-3xl">Online ordering is closed today</p>
                  <p className="mt-2 text-sm sm:text-base">
                    {onlineOrderingStatus.reason || 'Online ordering is closed today. Please call the restaurant if you need help.'}
                  </p>
                  {onlineOrderingStatus.pausedUntil && (
                    <p className="mt-2 text-xs text-[#b9ae9b]">Paused until {new Date(onlineOrderingStatus.pausedUntil).toLocaleString()}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="mb-6 grid gap-2 sm:grid-cols-3 sm:gap-3">
          <div className="flex items-center gap-3 rounded-[22px] bg-white p-4">
            <span className="jf-icon"><Clock className="h-4 w-4" /></span>
            <div>
              <p className="font-semibold text-foreground">Fast fulfillment</p>
              <p className="text-sm text-muted-foreground">{fulfillmentEstimate}</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-[22px] bg-white p-4">
            <span className="jf-icon"><ShieldCheck className="h-4 w-4" /></span>
            <div>
              <p className="font-semibold text-foreground">Secure payment</p>
              <p className="text-sm text-muted-foreground">Card details are protected by Square.</p>
            </div>
          </div>
          <div className="flex items-center gap-3 rounded-[22px] bg-white p-4">
            <span className="jf-icon"><Phone className="h-4 w-4" /></span>
            <div>
              <p className="font-semibold text-foreground">Need help?</p>
              <p className="text-sm text-muted-foreground">Call (305) 699-1430.</p>
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
          {/* Order Details */}
          <div className="min-w-0 space-y-4">
            {!showPayment ? (
              <>
                {/* Order Type Selection */}
                <Card className="jf-card">
                  <CardHeader>
                    <CardTitle className="font-serif text-3xl leading-none">Order Type</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <RadioGroup aria-label="Order type" className="gap-2" value={orderType} onValueChange={(value: 'pickup' | 'delivery') => setOrderType(value)}>
                      <div className="flex min-h-[56px] items-center gap-3 rounded-full bg-muted px-5 has-[[data-state=checked]]:bg-foreground has-[[data-state=checked]]:text-background">
                        <RadioGroupItem className="border-current text-current" value="pickup" id="pickup" />
                        <Label htmlFor="pickup" className="flex flex-1 cursor-pointer items-center gap-2 py-3 leading-snug">
                          <MapPin className="h-4 w-4 flex-shrink-0" />
                          Pickup (Ready in 15-20 minutes)
                        </Label>
                      </div>
                      <div className="flex min-h-[56px] items-center gap-3 rounded-full bg-muted px-5 has-[[data-state=checked]]:bg-foreground has-[[data-state=checked]]:text-background">
                        <RadioGroupItem className="border-current text-current" value="delivery" id="delivery" />
                        <Label htmlFor="delivery" className="flex flex-1 cursor-pointer items-center gap-2 py-3 leading-snug">
                          <Clock className="h-4 w-4 flex-shrink-0" />
                          Delivery (45-60 minutes) - $4.99 fee
                        </Label>
                      </div>
                    </RadioGroup>
                    
                    {orderType === 'pickup' && (
                      <div className="mt-4 rounded-2xl bg-background p-4">
                        <h4 className="mb-2 font-semibold">Pickup Location:</h4>
                        <p className="text-sm text-muted-foreground">
                          14417 SW 42nd St<br />
                          Miami, FL 33175<br />
                          (305) 699-1430
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Customer Information */}
                <Card className="jf-card">
                  <CardHeader>
                    <CardTitle className="font-serif text-3xl leading-none">Customer Information</CardTitle>
                    <p className="text-sm text-muted-foreground">Name, email and phone are required.</p>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="name">Full Name</Label>
                      <Input
                        className="jf-field"
                        id="name"
                        value={customerInfo.name}
                        onChange={(e) => setCustomerInfo(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="Enter your full name"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="email">Email Address</Label>
                      <Input
                        className="jf-field"
                        id="email"
                        type="email"
                        value={customerInfo.email}
                        onChange={(e) => setCustomerInfo(prev => ({ ...prev, email: e.target.value }))}
                        placeholder="Enter your email"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input
                        className="jf-field"
                        id="phone"
                        type="tel"
                        value={customerInfo.phone}
                        onChange={(e) => setCustomerInfo(prev => ({ ...prev, phone: e.target.value }))}
                        placeholder="(305) 555-0123"
                      />
                    </div>
                  </CardContent>
                </Card>

                {/* Delivery Information */}
                {orderType === 'delivery' && (
                  <Card className="jf-card">
                    <CardHeader>
                      <CardTitle className="font-serif text-3xl leading-none">Delivery Information</CardTitle>
                      <p className="text-sm text-muted-foreground">Street address and zip code are required.</p>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <Label htmlFor="address">Street Address</Label>
                        <Input
                          className="jf-field"
                          id="address"
                          value={deliveryInfo.address}
                          onChange={(e) => setDeliveryInfo(prev => ({ ...prev, address: e.target.value }))}
                          placeholder="123 Main Street"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label htmlFor="city">City</Label>
                          <Input
                            className="jf-field"
                            id="city"
                            value={deliveryInfo.city}
                            onChange={(e) => setDeliveryInfo(prev => ({ ...prev, city: e.target.value }))}
                          />
                        </div>
                        <div>
                          <Label htmlFor="zipCode">Zip Code</Label>
                          <Input
                            className="jf-field"
                            id="zipCode"
                            value={deliveryInfo.zipCode}
                            onChange={(e) => setDeliveryInfo(prev => ({ ...prev, zipCode: e.target.value }))}
                            placeholder="33175"
                          />
                        </div>
                      </div>

                      <div>
                        <Label htmlFor="deliveryNotes">Delivery Notes (Optional)</Label>
                        <Textarea
                          className="rounded-[14px] text-base"
                          id="deliveryNotes"
                          value={deliveryInfo.deliveryNotes}
                          onChange={(e) => setDeliveryInfo(prev => ({ ...prev, deliveryNotes: e.target.value }))}
                          placeholder="Building, apartment, or special instructions..."
                          rows={3}
                        />
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Order Notes (for both pickup and delivery) */}
                <Card className="jf-card">
                  <CardHeader>
                    <CardTitle className="font-serif text-3xl leading-none">Order Notes (Optional)</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Textarea
                      aria-label="Order notes"
                      className="rounded-[14px] text-base"
                      value={orderNotes}
                      onChange={(e) => setOrderNotes(e.target.value)}
                      placeholder="Any special requests for your order..."
                      rows={3}
                      maxLength={500}
                    />
                    <p className="mt-1 text-xs text-muted-foreground">{orderNotes.length}/500</p>
                  </CardContent>
                </Card>

                <Button
                  onClick={handleContinueToPayment}
                  className="jf-pill w-full disabled:bg-muted disabled:text-muted-foreground disabled:opacity-100"
                  size="lg"
                  disabled={isCheckingOrderingStatus || !!(onlineOrderingStatus && !onlineOrderingStatus.acceptingOrders)}
                >
                  {isCheckingOrderingStatus ? 'Checking Ordering Status...' : onlineOrderingStatus && !onlineOrderingStatus.acceptingOrders ? 'Online Ordering Closed Today' : 'Continue to Payment'}
                </Button>
              </>
            ) : (
              <Card className="jf-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 font-serif text-3xl leading-none">
                    <CreditCard className="h-5 w-5" />
                    Payment Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {duplicateOrder && (
                    <div role="alert" className="rounded-2xl border-2 border-foreground bg-[#f3ead8] p-5 text-foreground">
                      <p className="text-lg font-bold">You already placed this order.</p>
                      <p className="mt-1">
                        Order {duplicateOrder.orderId} was paid{typeof duplicateOrder.total === 'number' ? ` ($${duplicateOrder.total.toFixed(2)})` : ''} and is being prepared. Your card has not been charged again.
                      </p>
                      <div className="mt-4 flex flex-wrap gap-3">
                        <Button className="rounded-full" onClick={() => { clearCart(); setLocation(`/order-confirmation/${duplicateOrder.orderId}`); }}>
                          See my order
                        </Button>
                        <Button variant="outline" className="rounded-full" onClick={() => { allowDuplicateRef.current = true; setDuplicateOrder(null); }}>
                          Place another order anyway
                        </Button>
                      </div>
                    </div>
                  )}
                  {paymentNotice && !duplicateOrder && (
                    <div role="alert" className="rounded-2xl border border-foreground/30 bg-muted p-4 text-sm font-semibold text-foreground">
                      {paymentNotice}
                    </div>
                  )}
                  <div className="rounded-2xl bg-muted p-4 text-sm text-foreground">
                    <div className="flex items-start gap-2">
                      <ShieldCheck className="h-5 w-5 mt-0.5" />
                      <div>
                        <p className="font-semibold">Secure Square checkout</p>
                        <p>Your payment is encrypted. We’ll confirm your order and send details to the contact info you provided.</p>
                      </div>
                    </div>
                  </div>
                  <div className="[&_button]:h-[54px] [&_button]:rounded-full [&_.rounded-lg]:rounded-[22px]">
                  {!duplicateOrder && <SquarePaymentBasic
                    key={paymentKey}
                    amount={cartState.total}
                    onPaymentSuccess={handlePaymentSuccess}
                    onPaymentError={handlePaymentError}
                    applicationId={SQUARE_APPLICATION_ID}
                    locationId={SQUARE_LOCATION_ID}
                    customerInfo={customerInfo}
                    deliveryInfo={orderType === 'delivery' ? deliveryInfo : undefined}
                  />}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Order Summary */}
          <div className="min-w-0">
            <Card className="jf-card lg:sticky lg:top-24">
              <CardHeader>
                <CardTitle className="font-serif text-3xl leading-none">Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {cartState.items.map((item) => {
                  const modifierTotal = (item.modifiers || []).reduce((sum, m) => sum + m.price, 0);
                  const itemUnitPrice = item.price + modifierTotal;
                  const cartLineKey = item.cartLineId || String(item.id);

                  return (
                    <div key={cartLineKey} className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <h3 className="font-semibold leading-snug">{item.name}</h3>
                        {/* Show modifiers */}
                        {item.modifiers && item.modifiers.length > 0 && (
                          <div className="text-xs text-muted-foreground">
                            {item.modifiers.map(m => (
                              <span key={m.id} className="block">
                                + {formatModifierName(m.name)}{m.price > 0 ? ` ($${m.price.toFixed(2)})` : ''}
                              </span>
                            ))}
                          </div>
                        )}
                        {/* Show special instructions */}
                        {item.specialInstructions && (
                          <p className="text-xs italic text-muted-foreground">
                            Note: {item.specialInstructions}
                          </p>
                        )}
                        <p className="text-sm text-muted-foreground">
                          ${itemUnitPrice.toFixed(2)} × {item.quantity}
                        </p>
                      </div>
                      <span className="jf-price text-xl">
                        ${(itemUnitPrice * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  );
                })}
                
                {!showPayment && <CompleteYourMeal limit={3} />}

                <div className="border-t pt-4 space-y-2">
                  <div className="flex items-start gap-2 rounded-2xl bg-background p-3 text-sm text-foreground">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 flex-shrink-0" />
                    <span>{fulfillmentEstimate}. You’ll receive order confirmation after payment.</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>${cartState.subtotal.toFixed(2)}</span>
                  </div>
                  
                  <div className="flex justify-between">
                    <span>Tax:</span>
                    <span>${cartState.tax.toFixed(2)}</span>
                  </div>
                  
                  {cartState.deliveryFee > 0 && (
                    <div className="flex justify-between">
                      <span>Delivery Fee:</span>
                      <span>${cartState.deliveryFee.toFixed(2)}</span>
                    </div>
                  )}
                  
                  <div className="flex items-baseline justify-between border-t pt-3 text-lg font-semibold">
                    <span>Total:</span>
                    <span className="jf-price text-4xl">${cartState.total.toFixed(2)}</span>
                  </div>
                  <KianPointsLine context="checkout" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}