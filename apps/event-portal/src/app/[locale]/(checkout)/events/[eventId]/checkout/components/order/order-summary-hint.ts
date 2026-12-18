export const CHECKOUT_REGISTER_HINT_ID = 'checkout-register-selection-hint';

export function shouldShowCheckoutSelectionHint(input: {
  hasError: boolean;
  isReady: boolean;
  canProceedToNext: boolean;
}): boolean {
  return (
    !input.hasError && input.isReady && !input.canProceedToNext
  );
}