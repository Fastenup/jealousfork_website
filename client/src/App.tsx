import { lazy, Suspense } from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CartProvider } from "@/contexts/CartContext";
import OrderPage from "@/pages/OrderPage";
import CheckoutPage from "@/pages/CheckoutPage";

// Loaded on demand so ordering pages do not download them
const OrderConfirmationPage = lazy(() => import("@/pages/OrderConfirmationPage"));
const ProfessionalAdminPage = lazy(() => import("@/pages/ProfessionalAdminPage"));

// The marketing pages are rendered by the server (server/site). This app is ordering and admin only.
function Router() {
  return (
    <Switch>
      <Route path="/order" component={OrderPage} />
      <Route path="/checkout" component={CheckoutPage} />
      <Route path="/order-confirmation/:orderId" component={OrderConfirmationPage} />
      <Route path="/admin" component={ProfessionalAdminPage} />
      <Route component={OrderPage} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <CartProvider>
        <TooltipProvider>
          <Toaster />
          <Suspense fallback={<div className="min-h-screen" />}>
            <Router />
          </Suspense>
          <footer className="border-t border-border px-5 py-8 pb-24 text-center text-xs text-muted-foreground">
            Jealous Fork, 14417 SW 42nd St, Miami, FL 33175. <a className="underline" href="/privacy">Privacy</a>. <a className="underline" href="/terms">Terms</a>. Powered by <a className="underline" href="https://kian.kaiviu.com/">Kian</a>
          </footer>
        </TooltipProvider>
      </CartProvider>
    </QueryClientProvider>
  );
}

export default App;
