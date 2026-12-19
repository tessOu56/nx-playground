import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

import {
  getScopedTicketDetails,
  getScopedTotalAmount,
  getScopedTotalTickets,
  reconcileCheckoutScope,
} from './checkoutSelection';

import type { Event, Session } from '@/types';

// SSR 安全檢查
const isClient = () => typeof window !== 'undefined';

interface CheckoutUIState {
  eventId: string | null;
  selectedSession: string | null;
  selectedTickets: { [key: string]: number };
  selectedPaymentMethod: string | null;
  isProcessing: boolean;

  reconcileEventContext: (eventId: string, sessions: Session[] | undefined) => void;
  setSelectedSession: (sessionId: string | null) => void;
  setSelectedTickets: (tickets: { [key: string]: number }) => void;
  updateTicketQuantity: (ticketId: string, quantity: number) => void;
  setSelectedPaymentMethod: (method: string | null) => void;
  setProcessing: (processing: boolean) => void;
  clearCheckoutData: () => void;

  getTotalAmount: (event: Event) => number;
  getTotalTickets: (event: Event) => number;
  canProceed: (event: Event) => boolean;
  getSelectedSessionData: (event: Event) => Session | null;
  getSelectedTicketDetails: (event: Event) => Array<{
    name: string;
    quantity: number;
    price: number;
    currency: 'TWD' | 'JPY';
  }>;
}

const emptyCheckoutState = {
  eventId: null as string | null,
  selectedSession: null as string | null,
  selectedTickets: {} as { [key: string]: number },
  selectedPaymentMethod: null as string | null,
  isProcessing: false,
};

const createCheckoutStore = () => {
  if (!isClient()) {
    return create<CheckoutUIState>()(() => ({
      ...emptyCheckoutState,
      reconcileEventContext: () => {},
      setSelectedSession: () => {},
      setSelectedTickets: () => {},
      updateTicketQuantity: () => {},
      setSelectedPaymentMethod: () => {},
      setProcessing: () => {},
      clearCheckoutData: () => {},
      getTotalAmount: () => 0,
      getTotalTickets: () => 0,
      canProceed: () => false,
      getSelectedSessionData: () => null,
      getSelectedTicketDetails: () => [],
    }));
  }

  return create<CheckoutUIState>()(
    devtools(
      persist(
        (set, get) => ({
          ...emptyCheckoutState,

          reconcileEventContext: (eventId, sessions) => {
            const current = get();
            const next = reconcileCheckoutScope(eventId, sessions, {
              eventId: current.eventId,
              selectedSession: current.selectedSession,
              selectedTickets: current.selectedTickets,
            });
            if (
              next.eventId === current.eventId &&
              next.selectedSession === current.selectedSession &&
              JSON.stringify(next.selectedTickets) ===
                JSON.stringify(current.selectedTickets)
            ) {
              return;
            }
            set(
              {
                eventId: next.eventId,
                selectedSession: next.selectedSession,
                selectedTickets: next.selectedTickets,
                ...(current.eventId !== eventId
                  ? { selectedPaymentMethod: null }
                  : {}),
              },
              false,
              'reconcileEventContext'
            );
          },

          setSelectedSession: (sessionId: string | null) => {
            set(
              { selectedSession: sessionId, selectedTickets: {} },
              false,
              'setSelectedSession'
            );
          },

          setSelectedTickets: (tickets: { [key: string]: number }) => {
            set({ selectedTickets: tickets }, false, 'setSelectedTickets');
          },

          updateTicketQuantity: (ticketId: string, quantity: number) => {
            const currentTickets = get().selectedTickets;
            const newTickets = { ...currentTickets };

            if (quantity <= 0) {
              delete newTickets[ticketId];
            } else {
              newTickets[ticketId] = quantity;
            }

            set({ selectedTickets: newTickets }, false, 'updateTicketQuantity');
          },

          setSelectedPaymentMethod: (method: string | null) => {
            set(
              { selectedPaymentMethod: method },
              false,
              'setSelectedPaymentMethod'
            );
          },

          setProcessing: (processing: boolean) => {
            set({ isProcessing: processing }, false, 'setProcessing');
          },

          clearCheckoutData: () => {
            set({ ...emptyCheckoutState }, false, 'clearCheckoutData');
          },

          getTotalAmount: (event: Event) => {
            const { selectedSession, selectedTickets } = get();
            return getScopedTotalAmount(event, selectedSession, selectedTickets);
          },

          getTotalTickets: (event: Event) => {
            const { selectedSession, selectedTickets } = get();
            return getScopedTotalTickets(
              event,
              selectedSession,
              selectedTickets
            );
          },

          canProceed: (event: Event) => {
            const { selectedSession, selectedPaymentMethod, selectedTickets } =
              get();
            const totalTickets = get().getTotalTickets(event);
            const totalAmount = get().getTotalAmount(event);
            const needsPayment = totalAmount > 0;
            return Boolean(
              selectedSession &&
                totalTickets > 0 &&
                (!needsPayment || selectedPaymentMethod)
            );
          },

          getSelectedSessionData: (event: Event) => {
            const { selectedSession } = get();
            return (
              event.sessions?.find(session => session.id === selectedSession) ??
              null
            );
          },

          getSelectedTicketDetails: (event: Event) => {
            const { selectedSession, selectedTickets } = get();
            return getScopedTicketDetails(
              event,
              selectedSession,
              selectedTickets
            );
          },
        }),
        {
          name: 'checkout-ui-store-v2',
          partialize: state => ({
            eventId: state.eventId,
            selectedSession: state.selectedSession,
            selectedTickets: state.selectedTickets,
            selectedPaymentMethod: state.selectedPaymentMethod,
          }),
        }
      ),
      {
        name: 'checkout-ui-store',
      }
    )
  );
};

export const useCheckoutStore = createCheckoutStore();