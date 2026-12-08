import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { fieldErrors, reviewSubmissionSchema } from '@medt/shared';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ChipGroup } from '@/components/ChipGroup';
import { Screen } from '@/components/Screen';
import { EmptyState, ErrorState, LoadingState, Notice } from '@/components/States';
import { TextField } from '@/components/TextField';
import { messageFor, RepositoryError } from '@/data';
import { useAsync } from '@/hooks/useAsync';
import { useHospitalNames } from '@/hooks/useHospitalNames';
import { useApp } from '@/state/AppProvider';
import { spacing } from '@/theme/tokens';

const RATINGS = ['1', '2', '3', '4', '5'].map((v) => ({ value: v, label: `${v} ★` }));

export default function ReviewScreen() {
  const { inquiryId } = useLocalSearchParams<{ inquiryId: string }>();
  const { repo } = useApp();
  const inquiry = useAsync(() => repo.getInquiry(inquiryId), [repo, inquiryId]);
  const [hospitalId, setHospitalId] = useState<string>();
  const [rating, setRating] = useState<string>();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [submitError, setSubmitError] = useState<{ title: string; body: string } | null>(null);
  const names = useHospitalNames(inquiry.data?.hospitalIds ?? []).split(', ');

  if (inquiry.status === 'loading' && !inquiry.data) return <Screen><LoadingState /></Screen>;
  if (inquiry.status === 'error' || !inquiry.data) return <Screen><ErrorState {...messageFor(inquiry.error)} onAction={inquiry.reload} /></Screen>;
  if (state === 'done') {
    return (
      <Screen>
        <EmptyState icon="checkmark-circle-outline" title="Thank you" body="Your review will be checked by a moderator before it appears. We remove personal and medical details." actionLabel="Done" onAction={() => router.back()} />
      </Screen>
    );
  }

  const hospitalOptions = inquiry.data.hospitalIds.map((id, i) => ({ value: id, label: names[i] ?? id }));
  const selectedHospital = hospitalId ?? inquiry.data.hospitalIds[0];

  const submit = async () => {
    setSubmitError(null);
    const input = { inquiryId, hospitalId: selectedHospital ?? '', rating: Number(rating ?? 0), title, body, displayName };
    const parsed = reviewSubmissionSchema.safeParse(input);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    setErrors({});
    setState('sending');
    try {
      await repo.submitReview(input);
      setState('done');
    } catch (e) {
      if (e instanceof RepositoryError && e.fields) setErrors(e.fields);
      setSubmitError(messageFor(e));
      setState('idle');
    }
  };

  return (
    <Screen>
      <View style={{ gap: spacing.lg }}>
        <AppText tone="muted">
          Share your experience of the hospital's communication, support and facilities. Please don't include health details, names of staff or
          other patients, or claims about medical results.
        </AppText>
        {hospitalOptions.length > 1 ? <ChipGroup label="Hospital" options={hospitalOptions} value={selectedHospital} onChange={setHospitalId} /> : null}
        <ChipGroup label="Overall rating" options={RATINGS} value={rating} onChange={setRating} error={errors.rating} />
        <TextField label="Title" value={title} onChangeText={setTitle} maxLength={80} error={errors.title} />
        <TextField label="Your review" value={body} onChangeText={setBody} multiline maxLength={1500} maxLengthCounter={1500} error={errors.body} />
        <TextField label="Display name" why="Shown with your review. Use initials or a nickname if you prefer." value={displayName} onChangeText={setDisplayName} error={errors.displayName} />
        {submitError ? <Notice tone="danger" title={submitError.title} body={submitError.body} /> : null}
        <Button label="Submit for moderation" onPress={submit} loading={state === 'sending'} />
      </View>
    </Screen>
  );
}
