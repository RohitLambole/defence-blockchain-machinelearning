import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getLocalUser, loginLocalUser, logoutLocalUser } from '../services/api';

const WalletContext = createContext(null);
const TOKEN_KEY = 'defence-local-session';

export const WalletProvider = ({ children }) => {
  const [account, setAccount] = useState(null);
  const [role, setRole]       = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState(null);

  const login = useCallback(async (username, password) => {
    setError(null);
    setLoading(true);
    try {
      const { data } = await loginLocalUser({ username, password });
      window.sessionStorage.setItem(TOKEN_KEY, data.token);
      setAccount(data.user.username);
      setRole(data.user.role);
    } catch (err) {
      setError(err.response?.data?.error || 'Unable to sign in to the local demo.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const token = window.sessionStorage.getItem(TOKEN_KEY);
    if (!token) {
      setLoading(false);
      return;
    }

    getLocalUser()
      .then(({ data }) => {
        setAccount(data.user.username);
        setRole(data.user.role);
      })
      .catch(() => {
        window.sessionStorage.removeItem(TOKEN_KEY);
      })
      .finally(() => setLoading(false));
  }, []);

  const disconnect = useCallback(async () => {
    try {
      if (window.sessionStorage.getItem(TOKEN_KEY)) await logoutLocalUser();
    } catch (err) {
      console.error('Local sign-out request failed:', err);
    } finally {
      window.sessionStorage.removeItem(TOKEN_KEY);
      setAccount(null);
      setRole(null);
    }
  }, []);

  return (
    <WalletContext.Provider value={{ account, role, loading, error, login, disconnect }}>
      {children}
    </WalletContext.Provider>
  );
};

export const useWallet = () => useContext(WalletContext);
