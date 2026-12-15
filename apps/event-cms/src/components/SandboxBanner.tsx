export function SandboxBanner() {
  return (
    <div
      className='border-b border-amber-300 bg-amber-100 px-4 py-2 text-center text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100'
      role='status'
    >
      <strong className='font-semibold'>Sandbox／示範環境</strong>
      <span className='mx-2'>·</span>
      Metalcraft event-cms — 金流與真實收款不在此範圍；請搭配 event-portal
      標示之 demo 身份測試。
    </div>
  );
}