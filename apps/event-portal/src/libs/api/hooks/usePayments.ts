/** Online payments removed — stubs keep legacy imports compiling. */

export function usePaymentIntents(_orderId: string, _enabled = false) {
  return { data: { items: [] }, isLoading: false };
}

export function useCreatePaymentIntent() {
  return {
    mutateAsync: async (_orderId: string) => {
      throw new Error('Online payments are not available');
    },
    isPending: false,
  };
}