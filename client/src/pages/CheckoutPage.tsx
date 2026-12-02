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
  const fulfillmentEstimate = orderType === 'pickup' ? 'Pickup ready in 15–20 minutes' : 'Delivery usually arrives in 45–60 minutes';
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
        setLocation('/full-menu');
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
      };

      console.log('Submitting order with payment token:', paymentToken);
      const response = await squareService.createOrder(orderData);
      
      toast({
        title: 'Order Placed Successfully!',
        description: `Your order #${response.orderId} has been confirmed.`,
      });

      clearCart();
      setLocation(`/order-confirmation/${response.orderId}`);
    } catch (error) {
      console.error('Order submission failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      // Square payment tokens are single-use. Generate a fresh order idempotency key so
      // a second click with a newly tokenized card is not blocked by the failed attempt.
      setClientRequestId(createClientRequestId());
      toast({
        title: 'Order Failed',
        description: `There was an issue processing your order: ${errorMessage}`,
        variant: 'destructive',
      });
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
      <div className="min-h-screen bg-gray-50">
        <Navigation />
        <div className="container mx-auto px-4 py-8 pt-24">
          <div className="flex items-center justify-center">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading checkout...</p>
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
    <div className="min-h-screen bg-gray-50">
      <SEOHead 
        title="Checkout - Jealous Fork"
        description="Complete your order for delivery or pickup from Jealous Fork"
        canonical="https://www.jealousfork.com/checkout"
        noIndex
      />
      
      <Navigation />
      
      <div className="container mx-auto px-4 py-8 pt-24">
        <div className="mb-6">
          <Button
            variant="ghost"
            onClick={() => setLocation('/full-menu')}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Menu
          </Button>
          <h1 className="text-3xl font-bold">Checkout</h1>
          <p className="text-gray-600 mt-2">{fulfillmentEstimate}. Secure checkout with order confirmation by email.</p>
          <div className="mt-5 grid grid-cols-3 gap-2 text-sm">
            {[
              { step: 1, label: 'Info' },
              { step: 2, label: 'Payment' },
              { step: 3, label: 'Confirmation' },
            ].map((item) => (
              <div
                key={item.step}
                className={`rounded-full px-3 py-2 text-center font-medium ${
                  item.step <= currentStep
                    ? 'bg-gray-900 text-white'
                    : 'bg-white text-gray-500 border border-gray-200'
                }`}
              >
                {item.step}. {item.label}
              </div>
            ))}
          </div>
        </div>

        {onlineOrderingStatus && !onlineOrderingStatus.acceptingOrders && (
          <Card className="mb-6 border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5" />
                <div>
                  <p className="font-semibold text-red-900">Online ordering is closed today</p>
                  <p className="text-sm text-red-800 mt-1">
                    {onlineOrderingStatus.reason || 'Online ordering is closed today. Please call the restaurant if you need help.'}
                  </p>
                  {onlineOrderingStatus.pausedUntil && (
                    <p className="text-xs text-red-700 mt-2">Paused until {new Date(onlineOrderingStatus.pausedUntil).toLocaleString()}</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid sm:grid-cols-3 gap-3 mb-6">
          <div className="bg-white border rounded-xl p-4 flex items-start gap-3">
            <Clock className="h-5 w-5 text-green-600 mt-0.5" />
            <div>
              <p className="font-semibold text-gray-900">Fast fulfillment</p>
              <p className="text-sm text-gray-600">{fulfillmentEstimate}</p>
            </div>
          </div>
          <div className="bg-white border rounded-xl p-4 flex items-start gap-3">
            <ShieldCheck className="h-5 w-5 text-green-600 mt-0.5" />
            <div>
              <p className="font-semibold text-gray-900">Secure payment</p>
              <p className="text-sm text-gray-600">Card details are protected by Square.</p>
            </div>
          </div>
          <div className="bg-white border rounded-xl p-4 flex items-start gap-3">
            <Phone className="h-5 w-5 text-green-600 mt-0.5" />
            <div>
              <p className="font-semibold text-gray-900">Need help?</p>
              <p className="text-sm text-gray-600">Call (305) 699-1430.</p>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Order Details */}
          <div className="space-y-6">
            {!showPayment ? (
              <>
                {/* Order Type Selection */}
                <Card>
                  <CardHeader>
                    <CardTitle>Order Type</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <RadioGroup value={orderType} onValueChange={(value: 'pickup' | 'delivery') => setOrderType(value)}>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="pickup" id="pickup" />
                        <Label htmlFor="pickup" className="flex items-center gap-2 cursor-pointer">
                          <MapPin className="h-4 w-4" />
                          Pickup (Ready in 15-20 minutes)
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="delivery" id="delivery" />
                        <Label htmlFor="delivery" className="flex items-center gap-2 cursor-pointer">
                          <Clock className="h-4 w-4" />
                          Delivery (45-60 minutes) - $4.99 fee
                        </Label>
                      </div>
                    </RadioGroup>
                    
                    {orderType === 'pickup' && (
                      <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                        <h4 className="font-medium mb-2">Pickup Location:</h4>
                        <p className="text-sm text-gray-600">
                          14417 SW 42nd St<br />
                          Miami, FL 33175<br />
                          (305) 699-1430
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Customer Information */}
                <Card>
                  <CardHeader>
                    <CardTitle>Customer Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="name">Full Name *</Label>
                      <Input
                        id="name"
                        value={customerInfo.name}
                        onChange={(e) => setCustomerInfo(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="Enter your full name"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="email">Email Address *</Label>
                      <Input
                        id="email"
                        type="email"
                        value={customerInfo.email}
                        onChange={(e) => setCustomerInfo(prev => ({ ...prev, email: e.target.value }))}
                        placeholder="Enter your email"
                      />
                    </div>
                    
                    <div>
                      <Label htmlFor="phone">Phone Number *</Label>
                      <Input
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
                  <Card>
                    <CardHeader>
                      <CardTitle>Delivery Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <Label htmlFor="address">Street Address *</Label>
                        <Input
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
                            id="city"
                            value={deliveryInfo.city}
                            onChange={(e) => setDeliveryInfo(prev => ({ ...prev, city: e.target.value }))}
                          />
                        </div>
                        <div>
                          <Label htmlFor="zipCode">Zip Code *</Label>
                          <Input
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
                <Card>
                  <CardHeader>
                    <CardTitle>Order Notes (Optional)</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Textarea
                      value={orderNotes}
                      onChange={(e) => setOrderNotes(e.target.value)}
                      placeholder="Any special requests for your order..."
                      rows={3}
                      maxLength={500}
                    />
                    <p className="text-xs text-gray-400 mt-1">{orderNotes.length}/500</p>
                  </CardContent>
                </Card>

                <Button
                  onClick={handleContinueToPayment}
                  className="w-full"
                  size="lg"
                  disabled={isCheckingOrderingStatus || !!(onlineOrderingStatus && !onlineOrderingStatus.acceptingOrders)}
                >
                  {isCheckingOrderingStatus ? 'Checking Ordering Status...' : onlineOrderingStatus && !onlineOrderingStatus.acceptingOrders ? 'Online Ordering Closed Today' : 'Continue to Payment'}
                </Button>
              </>
            ) : (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CreditCard className="h-5 w-5" />
                    Payment Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="rounded-xl bg-green-50 border border-green-100 p-4 text-sm text-green-900">
                    <div className="flex items-start gap-2">
                      <ShieldCheck className="h-5 w-5 mt-0.5" />
                      <div>
                        <p className="font-semibold">Secure Square checkout</p>
                        <p>Your payment is encrypted. We’ll confirm your order and send details to the contact info you provided.</p>
                      </div>
                    </div>
                  </div>
                  <SquarePaymentBasic
                    amount={cartState.total}
                    onPaymentSuccess={handlePaymentSuccess}
                    onPaymentError={handlePaymentError}
                    applicationId={SQUARE_APPLICATION_ID}
                    locationId={SQUARE_LOCATION_ID}
                    customerInfo={customerInfo}
                    deliveryInfo={orderType === 'delivery' ? deliveryInfo : undefined}
                  />
                </CardContent>
              </Card>
            )}
          </div>

          {/* Order Summary */}
          <div>
            <Card className="sticky top-24">
              <CardHeader>
                <CardTitle>Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {cartState.items.map((item) => {
                  const modifierTotal = (item.modifiers || []).reduce((sum, m) => sum + m.price, 0);
                  const itemUnitPrice = item.price + modifierTotal;
                  const cartLineKey = item.cartLineId || String(item.id);

                  return (
                    <div key={cartLineKey} className="flex justify-between items-start">
                      <div className="flex-1">
                        <h4 className="font-medium">{item.name}</h4>
                        {/* Show modifiers */}
                        {item.modifiers && item.modifiers.length > 0 && (
                          <div className="text-xs text-gray-500">
                            {item.modifiers.map(m => (
                              <span key={m.id} className="block">
                                + {formatModifierName(m.name)}{m.price > 0 ? ` ($${m.price.toFixed(2)})` : ''}
                              </span>
                            ))}
                          </div>
                        )}
                        {/* Show special instructions */}
                        {item.specialInstructions && (
                          <p className="text-xs text-gray-400 italic">
                            Note: {item.specialInstructions}
                          </p>
                        )}
                        <p className="text-sm text-gray-600">
                          ${itemUnitPrice.toFixed(2)} × {item.quantity}
                        </p>
                      </div>
                      <span className="font-medium">
                        ${(itemUnitPrice * item.quantity).toFixed(2)}
                      </span>
                    </div>
                  );
                })}
                
                {!showPayment && <CompleteYourMeal limit={3} />}

                <div className="border-t pt-4 space-y-2">
                  <div className="rounded-xl bg-gray-50 p-3 text-sm text-gray-700 flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600 mt-0.5" />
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
                  
                  <div className="flex justify-between font-bold text-lg border-t pt-2">
                    <span>Total:</span>
                    <span>${cartState.total.toFixed(2)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}