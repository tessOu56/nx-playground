'use client';

import * as Popover from '@radix-ui/react-popover';
import { format, parseISO } from 'date-fns';
import { enUS, ja, zhTW } from 'date-fns/locale';
import { CalendarIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DayPicker } from 'react-day-picker';

import { cn } from '../../../utils';
import 'react-day-picker/style.css';

export type DatePickerLocale = 'zh-TW' | 'en' | 'ja';

export interface DatePickerProps {
  value?: string;
  onChange: (isoDate: string) => void;
  locale?: DatePickerLocale;
  placeholder?: string;
  id?: string;
  disabled?: boolean;
  'aria-label'?: string;
}

function pickerLocale(locale: DatePickerLocale) {
  switch (locale) {
    case 'en':
      return enUS;
    case 'ja':
      return ja;
    default:
      return zhTW;
  }
}

function parseValue(value?: string): Date | undefined {
  if (!value) return undefined;
  try {
    const parsed = parseISO(value);
    return Number.isNaN(parsed.getTime()) ? undefined : parsed;
  } catch {
    return undefined;
  }
}

export function DatePicker({
  value,
  onChange,
  locale = 'zh-TW',
  placeholder = '選擇日期',
  id,
  disabled,
  'aria-label': ariaLabel,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const selected = parseValue(value);
  const dfLocale = useMemo(() => pickerLocale(locale), [locale]);

  const label = selected
    ? format(selected, 'yyyy-MM-dd', { locale: dfLocale })
    : placeholder;
  const fieldName = ariaLabel ?? placeholder;
  const accessibleName = selected ? `${fieldName} ${label}` : fieldName;

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild>
        <button
          id={id}
          type='button'
          disabled={disabled}
          aria-label={accessibleName}
          className={cn(
            'inline-flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-left text-sm font-normal text-gray-700 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
            !selected && 'text-gray-400'
          )}
        >
          <span>{label}</span>
          <CalendarIcon className='h-4 w-4 opacity-60' aria-hidden />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          className='z-50 rounded-md border border-gray-200 bg-white p-3 shadow-md'
          align='start'
          aria-label={fieldName}
        >
          <DayPicker
            mode='single'
            selected={selected}
            onSelect={day => {
              if (!day) return;
              onChange(format(day, 'yyyy-MM-dd'));
              setOpen(false);
            }}
            locale={dfLocale}
            weekStartsOn={locale === 'en' ? 0 : 1}
            showOutsideDays
            classNames={{
              root: 'rdp-root text-sm',
              month_caption: 'font-medium text-gray-900 px-1 pb-2',
              day_button:
                'h-9 w-9 rounded-md hover:bg-gray-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600',
              selected:
                'bg-gray-900 text-white hover:bg-gray-900 focus-visible:bg-gray-900',
              today: 'font-semibold text-blue-700',
            }}
          />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}