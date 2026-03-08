import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { User, AuthState } from '../types';

const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;

interface AuthStore extends AuthState {
  sessionExpiresAt: number | null;
  lastMpesaRequestSentAt: number | null;
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  clearError: () => void;
  setLastMpesaRequestSentAt: (at: number) => void;
  clearLastMpesaRequestSentAt: () => void;
  setSessionExpiresAt: (at: number | null) => void;
  logout: () => void;
}

const initialState: AuthState = {
  isAuthenticated: false,
  isLoading: true,
  user: null,
  error: null,
};

export const useAuthStore = create<AuthStore>()(
  persist(
    (set) => ({
      ...initialState,
      sessionExpiresAt: null,
      lastMpesaRequestSentAt: null,

      setUser: (user) =>
        set({
          user,
          isAuthenticated: !!user,
          error: null,
          sessionExpiresAt: user ? Date.now() + ONE_YEAR_MS : null,
        }),

      setLoading: (isLoading) => set({ isLoading }),

      setError: (error) => set({ error }),

      clearError: () => set({ error: null }),

      setLastMpesaRequestSentAt: (at) => set({ lastMpesaRequestSentAt: at }),

      clearLastMpesaRequestSentAt: () => set({ lastMpesaRequestSentAt: null }),

      setSessionExpiresAt: (at) => set({ sessionExpiresAt: at }),

      logout: () => set({ ...initialState, sessionExpiresAt: null, lastMpesaRequestSentAt: null }),
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        isAuthenticated: state.isAuthenticated,
        user: state.user,
        sessionExpiresAt: state.sessionExpiresAt,
        lastMpesaRequestSentAt: state.lastMpesaRequestSentAt,
      }),
    }
  )
);

// Check-in Store
interface CheckInState {
  lastCheckIn: Date | null;
  nextCheckInDue: Date | null;
  isCheckingIn: boolean;
  missedCount: number;
  
  // Actions
  setLastCheckIn: (date: Date) => void;
  setNextCheckInDue: (date: Date) => void;
  setCheckingIn: (checking: boolean) => void;
  setMissedCount: (count: number) => void;
  resetCheckIn: () => void;
}

const initialCheckInState: CheckInState = {
  lastCheckIn: null,
  nextCheckInDue: null,
  isCheckingIn: false,
  missedCount: 0,
};

function reviveCheckInStorage(key: string, value: unknown): unknown {
  if ((key === 'lastCheckIn' || key === 'nextCheckInDue') && typeof value === 'string') {
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
  }
  return value;
}

export const useCheckInStore = create<CheckInState>()(
  persist(
    (set) => ({
      ...initialCheckInState,

      setLastCheckIn: (date) => set({ lastCheckIn: date }),

      setNextCheckInDue: (date) => set({ nextCheckInDue: date }),

      setCheckingIn: (checking) => set({ isCheckingIn: checking }),

      setMissedCount: (count) => set({ missedCount: count }),

      resetCheckIn: () => set(initialCheckInState),
    }),
    {
      name: 'checkin-storage',
      storage: createJSONStorage(() => AsyncStorage, { reviver: reviveCheckInStorage }),
    }
  )
);

// Emergency Contacts Store
import type { EmergencyContact } from '../types';

interface EmergencyContactsState {
  contacts: EmergencyContact[];
  isLoading: boolean;
  error: string | null;

  // Actions
  setContacts: (contacts: EmergencyContact[]) => void;
  addContact: (contact: EmergencyContact) => void;
  updateContact: (id: string, updates: Partial<EmergencyContact>) => void;
  removeContact: (id: string) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

const initialContactsState: EmergencyContactsState = {
  contacts: [],
  isLoading: false,
  error: null,
};

export const useEmergencyContactsStore = create<EmergencyContactsState>()(
  persist(
    (set) => ({
      ...initialContactsState,

      setContacts: (contacts) => set({ contacts }),

      addContact: (contact) =>
        set((state) => ({
          contacts: [...state.contacts, contact],
        })),

      updateContact: (id, updates) =>
        set((state) => ({
          contacts: state.contacts.map((c) =>
            c.id === id ? { ...c, ...updates } : c
          ),
        })),

      removeContact: (id) =>
        set((state) => ({
          contacts: state.contacts.filter((c) => c.id !== id),
        })),

      setLoading: (isLoading) => set({ isLoading }),

      setError: (error) => set({ error }),
    }),
    {
      name: 'emergency-contacts-storage',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({ contacts: state.contacts }),
    }
  )
);
