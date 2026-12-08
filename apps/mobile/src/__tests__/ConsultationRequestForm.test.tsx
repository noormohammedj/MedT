import { fireEvent, render, screen } from '@testing-library/react-native';
import { CONSENT_TEXT_VERSION, DEMO_HOSPITALS, type ConsultationRequestInput } from '@medt/shared';
import { ConsultationRequestForm } from '@/features/request/ConsultationRequestForm';
import { RepositoryError } from '@/data/errors';

const hospital = DEMO_HOSPITALS[0]!;

async function renderForm(onSubmit = jest.fn(async (_input: ConsultationRequestInput) => undefined)) {
  await render(
    <ConsultationRequestForm candidates={[hospital]} initialHospitalIds={[hospital.id]} initialSpecialtyId="cardiology" onSubmit={onSubmit} />,
  );
  return onSubmit;
}

async function fillValidDetails() {
  await fireEvent.changeText(screen.getByLabelText('Full name'), 'Fictional Patient');
  await fireEvent.changeText(screen.getByLabelText('Email'), 'fictional@example.com');
  await fireEvent.changeText(screen.getByLabelText(/Mobile number without country code/), '91234567');
  await fireEvent.press(screen.getByRole('radio', { name: 'Singapore' }));
  await fireEvent.changeText(screen.getByLabelText('What would you like to ask?'), 'I would like to ask what the consultation includes and the likely cost.');
}

async function giveRequiredConsent() {
  await fireEvent.press(screen.getByTestId('consent-hospitals'));
  await fireEvent.press(screen.getByTestId('consent-not-appointment'));
}

describe('ConsultationRequestForm', () => {
  it('keeps Send disabled until explicit consent is given', async () => {
    const onSubmit = await renderForm();
    await fillValidDetails();
    expect(screen.getByTestId('submit-inquiry')).toBeDisabled();

    await fireEvent.press(screen.getByTestId('consent-hospitals'));
    expect(screen.getByTestId('submit-inquiry')).toBeDisabled();

    await fireEvent.press(screen.getByTestId('consent-not-appointment'));
    expect(screen.getByTestId('submit-inquiry')).toBeEnabled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('names the selected hospital in the consent text', async () => {
    await renderForm();
    expect(screen.getByText(new RegExp(`will be sent to ${hospital.name}`))).toBeOnTheScreen();
  });

  it('shows field errors and does not submit invalid details', async () => {
    const onSubmit = await renderForm();
    await giveRequiredConsent();
    await fireEvent.changeText(screen.getByLabelText('Email'), 'not-an-email');
    await fireEvent.press(screen.getByTestId('submit-inquiry'));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Enter a valid email address.')).toBeOnTheScreen();
    expect(screen.getByText(/at least 20 characters/)).toBeOnTheScreen();
    expect(screen.getByText('Please check the highlighted details')).toBeOnTheScreen();
  });

  it('requires coordinator consent when coordinator help is requested', async () => {
    const onSubmit = await renderForm();
    await fillValidDetails();
    await giveRequiredConsent();
    await fireEvent.press(screen.getByRole('checkbox', { name: 'Ask a MedT coordinator to help me choose' }));
    expect(screen.getByTestId('submit-inquiry')).toBeDisabled();
    await fireEvent.press(screen.getByTestId('consent-coordinator'));
    expect(screen.getByTestId('submit-inquiry')).toBeEnabled();
    await fireEvent.press(screen.getByTestId('submit-inquiry'));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0]![0].consent).toEqual({
      shareWithSelectedHospitals: true,
      shareWithCoordinator: true,
      acknowledgesNotAnAppointment: true,
      consentTextVersion: CONSENT_TEXT_VERSION,
    });
  });

  it('submits a valid inquiry with only the necessary fields', async () => {
    const onSubmit = await renderForm();
    await fillValidDetails();
    await giveRequiredConsent();
    await fireEvent.press(screen.getByTestId('submit-inquiry'));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    const input = onSubmit.mock.calls[0]![0];
    expect(input.hospitalIds).toEqual([hospital.id]);
    expect(input.contact).toMatchObject({ fullName: 'Fictional Patient', countryOfResidence: 'Singapore', phone: { countryCode: '+65', number: '91234567' } });
    expect(Object.keys(input).sort()).toEqual(['consent', 'contact', 'hospitalIds', 'inquiryText', 'requestCoordinatorAssistance', 'specialtyId', 'travelTimeframe', 'tripHelp']);
    expect(input.tripHelp).toEqual([]);
  });

  it('shows a safe error message when sending fails', async () => {
    const onSubmit = jest.fn(async (_input: ConsultationRequestInput): Promise<undefined> => {
      throw new RepositoryError('network', 'Could not reach MedT.');
    });
    await renderForm(onSubmit);
    await fillValidDetails();
    await giveRequiredConsent();
    await fireEvent.press(screen.getByTestId('submit-inquiry'));
    expect(await screen.findByText("Couldn't reach MedT")).toBeOnTheScreen();
    expect(screen.getByText(/Nothing was sent/)).toBeOnTheScreen();
  });

  it('blocks sending while offline', async () => {
    await render(
      <ConsultationRequestForm candidates={[hospital]} initialHospitalIds={[hospital.id]} onSubmit={jest.fn()} isOffline />,
    );
    await fireEvent.press(screen.getByTestId('consent-hospitals'));
    await fireEvent.press(screen.getByTestId('consent-not-appointment'));
    expect(screen.getByTestId('submit-inquiry')).toBeDisabled();
    expect(screen.getByText("You're offline")).toBeOnTheScreen();
  });
});
