import { type Metadata } from 'next';

import { TicketScanClient } from './TicketScanClient';

import { PageConfigs } from '@/libs';

export const { dynamic, revalidate, fetchCache, ssr } = PageConfigs.form;

export const metadata: Metadata = {
  title: '掃描簽到 | Metalcraft Events',
  description: '工作人員掃描或輸入票號，核對來賓出示的入場券',
  robots: 'noindex, nofollow',
};

export default function TicketScanPage() {
  return (
    <div className='min-h-screen bg-gray-50'>
      <div className='page-container'>
        <TicketScanClient />
      </div>
    </div>
  );
}
