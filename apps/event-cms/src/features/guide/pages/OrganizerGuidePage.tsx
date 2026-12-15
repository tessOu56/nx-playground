import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@nx-playground/ui-components';
import { NavLink } from 'react-router-dom';

const steps = [
  {
    title: '1. 建立活動標題與介紹',
    body: '在「活動管理」→ 新增活動，填寫標題、地點、介紹與封面。可選活動 kind（talk／auction／exhibition）寫入 event.data。',
  },
  {
    title: '2. 新增場次（sessions）',
    body: '在場次區塊設定日期、起迄時間與名額。第一個場次會對應 API 的 startDate／endDate。',
  },
  {
    title: '3. 票種（可選）',
    body: '免費活動可略過收款設定。沙盒中實際金流走 event-portal 的 mock 結帳，不在本 CMS 設定真實帳戶。',
  },
  {
    title: '4. 發佈',
    body: '將可見性設為公開並儲存／發佈。狀態會對應 API 的 published。發佈成功後可在 portal 活動列表驗證。',
  },
] as const;

export function OrganizerGuidePage() {
  return (
    <div className='mx-auto max-w-3xl space-y-6'>
      <header>
        <h1 className='text-2xl font-semibold text-text-primary'>
          主辦操作指南（沙盒）
        </h1>
        <p className='mt-2 text-sm text-text-secondary'>
          本 CMS 為 Metalcraft 外部測試沙盒，資料經 BFF 轉發至 Nest 或 api-mock。
          登入請使用 event-portal 的 Better Auth 主辦帳號（見{' '}
          <code className='text-xs'>apps/event-cms/README.md</code>）。
        </p>
      </header>

      <Card className='border-amber-200 bg-amber-50/80 dark:border-amber-900 dark:bg-amber-950/30'>
        <CardHeader className='pb-2'>
          <CardTitle className='text-base'>快速連結</CardTitle>
        </CardHeader>
        <CardContent className='space-y-2 text-sm'>
          <p>
            <NavLink to='/events' className='text-primary-600 underline'>
              前往活動管理
            </NavLink>
          </p>
          <p>
            <NavLink to='/ops/market' className='text-primary-600 underline'>
              市場／競品概覽
            </NavLink>
          </p>
        </CardContent>
      </Card>

      <ol className='space-y-4'>
        {steps.map(step => (
          <li key={step.title}>
            <Card>
              <CardHeader className='pb-2'>
                <CardTitle className='text-base'>{step.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className='text-sm text-text-secondary'>{step.body}</p>
              </CardContent>
            </Card>
          </li>
        ))}
      </ol>
    </div>
  );
}