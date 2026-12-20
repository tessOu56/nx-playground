/** @vitest-environment jsdom */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { DatePicker } from './DatePicker';

describe('DatePicker', () => {
  it('opens with keyboard and selects a day', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <DatePicker
        value='2027-06-01'
        onChange={onChange}
        locale='zh-TW'
        aria-label='選擇場次日期'
      />
    );

    const trigger = screen.getByRole('button', {
      name: '選擇場次日期 2027-06-01',
    });
    trigger.focus();
    await user.keyboard('{Enter}');

    const day = await screen.findByRole('button', { name: /15日/i });
    await user.click(day);

    expect(onChange).toHaveBeenCalled();
  });

  it('renders Japanese weekday labels when locale is ja', async () => {
    const user = userEvent.setup();
    render(
      <DatePicker
        value='2027-06-01'
        onChange={vi.fn()}
        locale='ja'
        aria-label='日付を選択'
      />
    );
    await user.click(
      screen.getByRole('button', { name: '日付を選択 2027-06-01' })
    );
    expect(await screen.findByText('月')).toBeTruthy();
    expect(screen.getByRole('dialog', { name: '日付を選択' })).toBeTruthy();
  });
});