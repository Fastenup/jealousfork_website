import { useEffect, useState } from 'react';

// The server holds the session (httpOnly cookie); this only mirrors its state.
export function useAdminAuth() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showLogin, setShowLogin] = useState(false);

  useEffect(() => {
    fetch('/api/admin/session')
      .then((response) => response.json())
      .then((session) => session.authenticated === true)
      .catch(() => false)
      .then((authenticated) => {
        setIsAuthenticated(authenticated);
        setShowLogin(!authenticated);
      });
  }, []);

  const handleAdminLogin = async (password: string): Promise<boolean> => {
    const response = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password }),
    });
    if (!response.ok) return false;
    setIsAuthenticated(true);
    setShowLogin(false);
    return true;
  };

  const handleAdminLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    setIsAuthenticated(false);
    setShowLogin(true);
  };

  return { isAuthenticated, showLogin, handleAdminLogin, handleAdminLogout };
}
