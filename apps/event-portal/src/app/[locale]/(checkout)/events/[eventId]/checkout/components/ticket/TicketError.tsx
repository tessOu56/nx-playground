import { demoCopy } from '@/libs/i18n/demo-copy';
import type { CheckoutPresentationMode } from '@/libs/catalog/checkout-presentation';

interface TicketErrorProps {
  type: 'no-session-selected' | 'no-tickets' | 'loading-error';
  locale?: string;
  mode?: CheckoutPresentationMode;
}

export function TicketError({
  type,
  locale = 'zh-TW',
  mode = 'register',
}: TicketErrorProps) {
  const copy = demoCopy(locale);
  const heading =
    mode === 'waitlist'
      ? copy.notifyWaitlistTitle
      : mode === 'notify'
        ? copy.notifyOnSaleTitle
        : copy.checkoutSelectTicketsTitle;
  const getErrorContent = () => {
    switch (type) {
      case 'no-session-selected':
        return {
          title: copy.checkoutNotifySelectSession,
          message:
            mode === 'waitlist'
              ? copy.checkoutWaitlistSelectSessionHint
              : mode === 'notify'
                ? copy.checkoutNotifySelectSessionHint
                : copy.checkoutSelectTicketsHint,
          color: 'text-gray-400',
        };
      case 'no-tickets':
        return {
          title: heading,
          message:
            mode === 'waitlist'
              ? copy.notifyWaitlistBody
              : mode === 'notify'
                ? copy.notifyOnSaleBody
                : copy.checkoutNoTicketsHint,
          color: 'text-orange-500',
        };
      case 'loading-error':
        return {
          title: '載入票券資料失敗',
          message: '請檢查網路連線或稍後再試',
          color: 'text-red-500',
        };
      default:
        return {
          title: '票券資料異常',
          message: '請聯繫主辦方確認',
          color: 'text-orange-500',
        };
    }
  };

  const { title, message, color } = getErrorContent();

  return (
    <div className='bg-white rounded-lg shadow-md p-6' data-ticket-selector>
      <h2
        className='text-xl font-semibold text-gray-900 mb-4'
        data-testid='checkout-ticket-heading'
      >
        {heading}
      </h2>
      <div className='text-center py-8'>
        <div className={`${color} text-lg font-medium mb-2`}>{title}</div>
        <p className='text-gray-600 text-sm'>{message}</p>
      </div>
    </div>
  );
}
