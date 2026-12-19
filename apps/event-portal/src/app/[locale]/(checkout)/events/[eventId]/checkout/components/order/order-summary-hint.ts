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

type CheckoutCopy = ReturnType<
  typeof import('@/libs/i18n/demo-copy').demoCopy
>;

export function checkoutSelectionHintCopy(
  copy: CheckoutCopy,
  isFreeCheckout: boolean
): string {
  return isFreeCheckout
    ? copy.checkoutRegisterSelectionHintFree
    : copy.checkoutRegisterSelectionHint;
}