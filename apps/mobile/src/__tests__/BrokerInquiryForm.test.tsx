import { fireEvent, render, screen } from '@testing-library/react-native';
import { DEMO_HOSPITALS } from '@medt/shared';
import { BrokerInquiryForm, parseLocalDateTime } from '@/features/broker/BrokerInquiryForm';

describe('BrokerInquiryForm', () => {
  it('cannot submit until patient consent is recorded', async () => {
    const onSubmit = jest.fn();
    await render(<BrokerInquiryForm hospitals={DEMO_HOSPITALS} onSubmit={onSubmit} />);
    expect(screen.getByTestId('broker-submit')).toBeDisabled();
    await fireEvent.press(screen.getByTestId('broker-consent'));
    expect(screen.getByTestId('broker-submit')).toBeEnabled();
  });

  it('rejects a draft without consent details', async () => {
    const onSubmit = jest.fn();
    await render(<BrokerInquiryForm hospitals={DEMO_HOSPITALS} onSubmit={onSubmit} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Save draft' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Record that the patient consented before sharing their details.')).toBeOnTheScreen();
    expect(screen.getByText('Choose how consent was given.')).toBeOnTheScreen();
  });
});

describe('parseLocalDateTime', () => {
  it('parses local date-times and rejects malformed input', () => {
    expect(parseLocalDateTime('2026-12-01 09:30')).toBe(new Date(2026, 11, 1, 9, 30).toISOString());
    expect(parseLocalDateTime('01/12/2026')).toBe('');
  });
});
