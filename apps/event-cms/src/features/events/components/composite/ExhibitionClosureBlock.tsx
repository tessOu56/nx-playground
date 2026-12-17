import { DatePicker, Input } from '@nx-playground/ui-components';
import { Controller, useFormContext } from 'react-hook-form';

import { type EventFormValue } from '../../types';
import { Text } from '../core';

/** Optional official closure window (exhibitions) — stored in catalog `closures`. */
export function ExhibitionClosureBlock() {
  const { control, register } = useFormContext<EventFormValue>();

  return (
    <div className='flex w-full flex-col gap-4 rounded-lg border border-dashed border-border-primary p-4'>
      <div>
        <Text variant='content'>展覽休館（選填）</Text>
        <Text variant='note' className='mt-1 text-start'>
          僅填官方公告的休館區間；不確定時請留空。
        </Text>
      </div>
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
        <div className='flex flex-col gap-2'>
          <Text variant='content'>休館起日</Text>
          <Controller
            name='closureStartDate'
            control={control}
            render={({ field }) => (
              <DatePicker
                value={field.value ?? ''}
                onChange={field.onChange}
                locale='zh-TW'
                placeholder='選擇開始日期'
                aria-label='休館開始日期'
              />
            )}
          />
        </div>
        <div className='flex flex-col gap-2'>
          <Text variant='content'>休館迄日</Text>
          <Controller
            name='closureEndDate'
            control={control}
            render={({ field }) => (
              <DatePicker
                value={field.value ?? ''}
                onChange={field.onChange}
                locale='zh-TW'
                placeholder='選擇結束日期'
                aria-label='休館結束日期'
              />
            )}
          />
        </div>
      </div>
      <div className='flex flex-col gap-2'>
        <Text variant='content'>休館摘要（zh-TW，選填）</Text>
        <Input
          {...register('closureSummary')}
          placeholder='例：休館：12/28–1/5 年末年始'
        />
      </div>
    </div>
  );
}