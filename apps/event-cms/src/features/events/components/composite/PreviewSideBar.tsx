import { usePreviewStore } from '../../stores';
import { Text } from '../core';

/** Sandbox: real bank "prefer payment" accounts are out of scope — show mock note only. */
export function PreviewSideBar() {
  const isOpenPrefer = usePreviewStore(state => state.openPreferAccount);

  if (!isOpenPrefer) {
    return <div className='w-[360px] py-4' />;
  }

  return (
    <div className='w-[360px] py-4 px-6'>
      <div className='flex flex-col gap-3 rounded-xl border border-dashed border-border-primary bg-background-secondary/60 p-4'>
        <Text variant='title'>收款（沙盒 mock）</Text>
        <Text variant='content'>
          本分支不開放「常用帳戶」與真實銀行帳戶維護。付費路徑請在 event-portal
          使用標示的 demo／mock 結帳驗證。
        </Text>
        <Text variant='note'>
          CMS 內票種價格僅供預覽；勿在此輸入真實金流憑證。
        </Text>
      </div>
    </div>
  );
}