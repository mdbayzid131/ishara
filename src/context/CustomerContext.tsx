'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

export interface CustomerProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  defaultAddress: string;
  defaultDeliveryZone: 'inside_dhaka' | 'outside_dhaka';
}

interface CustomerContextValue {
  customer: CustomerProfile | null;
  isLoading: boolean;
  setCustomer: (customer: CustomerProfile | null) => void;
  refreshCustomer: () => Promise<void>;
  logout: () => Promise<void>;
}

const CustomerContext = createContext<CustomerContextValue>({
  customer: null,
  isLoading: true,
  setCustomer: () => {},
  refreshCustomer: async () => {},
  logout: async () => {},
});

export function CustomerProvider({ children }: { children: React.ReactNode }) {
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshCustomer = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      const data = await res.json();
      setCustomer(data?.authenticated && data?.customer ? data.customer : null);
    } catch {
      setCustomer(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/me', { cache: 'no-store' })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setCustomer(data?.authenticated && data?.customer ? data.customer : null);
      })
      .catch(() => {
        if (active) setCustomer(null);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      setCustomer(null);
    }
  }, []);

  return (
    <CustomerContext.Provider value={{ customer, isLoading, setCustomer, refreshCustomer, logout }}>
      {children}
    </CustomerContext.Provider>
  );
}

export function useCustomer() {
  return useContext(CustomerContext);
}
