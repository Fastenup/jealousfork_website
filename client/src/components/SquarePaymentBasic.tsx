import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface SquarePaymentBasicProps {
  amount: number;
  onPaymentSuccess: (token: string) => void;
  onPaymentError: (error: string) => void;
  applicationId: string;
  locationId: string;
  customerInfo?: { name?: string; email?: string; phone?: string };
  deliveryInfo?: unknown;
}

declare global {
  interface Window {
    Square: any;
  }
}

export default function SquarePaymentBasic({
  amount,
  onPaymentSuccess,
  onPaymentError,
  applicationId,
  locationId,
  customerInfo,
}: SquarePaymentBasicProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [squareLoaded, setSquareLoaded] = useState(false);
  const [cardReady, setCardReady] = useState(false);

  // Use refs for callbacks to prevent re-initialization on callback changes
  const onPaymentSuccessRef = useRef(onPaymentSuccess);
  const onPaymentErrorRef = useRef(onPaymentError);
  const isInitializedRef = useRef(false);
  const paymentStartedRef = useRef(false);

  // Keep refs updated with latest callbacks
  useEffect(() => {
    onPaymentSuccessRef.current = onPaymentSuccess;
    onPaymentErrorRef.current = onPaymentError;
  });

  useEffect(() => {
    const loadSquareSDK = async () => {
      try {
        // Check if Square is already loaded
        if (window.Square) {
          setSquareLoaded(true);
          setIsLoading(false);
          return;
        }

        // Load Square SDK
        const script = document.createElement('script');
        script.src = 'https://web.squarecdn.com/v1/square.js';
        script.async = true;
        
        script.onload = () => {
          console.log('Square SDK loaded');
          setSquareLoaded(true);
          setIsLoading(false);
        };
        
        script.onerror = () => {
          console.error('Failed to load Square SDK');
          onPaymentErrorRef.current('Failed to load payment system');
          setIsLoading(false);
        };

        document.head.appendChild(script);
      } catch (error) {
        console.error('Error loading Square SDK:', error);
        onPaymentErrorRef.current('Payment system initialization failed');
        setIsLoading(false);
      }
    };

    loadSquareSDK();
  }, []); // Empty deps - SDK loads once

  useEffect(() => {
    if (!squareLoaded) return;

    // Prevent re-initialization if already initialized
    if (isInitializedRef.current) {
      console.log('Square card already initialized, skipping');
      return;
    }

    const initializeSquarePayments = async () => {
      try {
        console.log('Initializing Square payments with ID:', applicationId, 'Location:', locationId);

        // Wait for DOM to be ready
        await new Promise(resolve => setTimeout(resolve, 200));

        // Check if already initialized (double-check)
        if ((window as any).squareCard && isInitializedRef.current) {
          console.log('Square card already exists, skipping initialization');
          return;
        }

        // Check if container exists
        const container = document.getElementById('square-card-form');
        if (!container) {
          console.error('Square container not found in DOM');
          throw new Error('Square container not found');
        }

        console.log('Container found, initializing Square payments...');

        // Initialize payments
        const payments = window.Square.payments(applicationId, locationId);
        console.log('Square payments object created');

        // Create card payment method - minimal styling to avoid selector errors
        const card = await payments.card();
        console.log('Square card object created');

        // Only clear and attach if not already initialized
        if (!isInitializedRef.current) {
          // Clear container first
          container.innerHTML = '';

          // Attach to the card container
          await card.attach('#square-card-form');
          console.log('Square payment form attached successfully');

          // Store card instance for payment processing
          (window as any).squareCard = card;
          isInitializedRef.current = true;
          setCardReady(true);
        }

      } catch (error: any) {
        console.error('Square initialization error:', error);
        onPaymentErrorRef.current(`Payment form initialization failed: ${error?.message || 'Unknown error'}`);
      }
    };

    initializeSquarePayments();
  }, [squareLoaded, applicationId, locationId]); // Removed onPaymentError from deps

  const handlePayment = async () => {
    if (paymentStartedRef.current || isProcessing) {
      return;
    }

    if (!window.Square || !(window as any).squareCard) {
      onPaymentErrorRef.current('Payment system not ready');
      return;
    }

    paymentStartedRef.current = true;
    setIsProcessing(true);

    try {
      const card = (window as any).squareCard;
      
      // Required verification details for production tokenization
      // Square Web Payments expects the verification amount in DOLLARS as a string ("61.28").
      // Sending cents here made banks see a check for 100x the order (Amex showed $6,128 for a $61.28 order, 2027-01-01).
      const nameParts = (customerInfo?.name || '').trim().split(/\s+/).filter(Boolean);
      const billingContact: Record<string, string> = { countryCode: 'US' };
      if (nameParts.length) {
        billingContact.givenName = nameParts[0];
        if (nameParts.length > 1) billingContact.familyName = nameParts.slice(1).join(' ');
      }
      if (customerInfo?.email) billingContact.email = customerInfo.email.trim();
      if (customerInfo?.phone) billingContact.phone = customerInfo.phone.replace(/[^0-9+]/g, '');
      const verificationDetails = {
        intent: 'CHARGE',
        amount: (Math.round(amount * 100) / 100).toFixed(2),
        currencyCode: 'USD',
        customerInitiated: true,
        sellerKeyedIn: false,
        billingContact,
      };

      const result = await card.tokenize(verificationDetails);
      
      if (result.status === 'OK') {
        console.log('Payment tokenized successfully with token:', result.token.substring(0, 20) + '...');
        onPaymentSuccessRef.current(result.token);
      } else {
        let errorMessage = 'Payment failed';
        if (result.errors) {
          errorMessage = result.errors.map((error: any) => error.message || error.detail).join(', ');
        }
        console.error('Tokenization failed:', result.errors);
        onPaymentErrorRef.current(errorMessage);
      }
    } catch (error) {
      console.error('Payment processing error:', error);
      onPaymentErrorRef.current('Payment processing failed');
    } finally {
      setIsProcessing(false);
      paymentStartedRef.current = false;
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Payment Information</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900"></div>
            <span className="ml-3">Loading payment system...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Payment Information</CardTitle>
        <p className="text-sm text-gray-600">
          Enter your card details below. Total: ${amount.toFixed(2)}
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        <div 
          id="square-card-form"
          className="min-h-[150px] p-4 border border-gray-300 rounded-md bg-white"
          style={{ position: 'relative', zIndex: 1 }}
        >
          {!squareLoaded && (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
              <span className="ml-2 text-gray-600">Loading payment form...</span>
            </div>
          )}
        </div>
        
        <Button
          onClick={handlePayment}
          disabled={isProcessing || !squareLoaded || !cardReady}
          className="w-full"
          size="lg"
        >
          {isProcessing ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Processing Payment...
            </>
          ) : (
            `Pay $${amount.toFixed(2)}`
          )}
        </Button>
      </CardContent>
    </Card>
  );
}