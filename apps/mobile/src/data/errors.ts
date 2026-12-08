export type RepositoryErrorKind = 'offline' | 'network' | 'validation' | 'unauthorized' | 'forbidden' | 'not_found' | 'conflict' | 'rate_limited' | 'server';

/** Errors surfaced to screens. Messages are safe to display. */
export class RepositoryError extends Error {
  constructor(
    public readonly kind: RepositoryErrorKind,
    message: string,
    public readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = 'RepositoryError';
  }
}

export function messageFor(error: unknown): { title: string; body: string } {
  if (error instanceof RepositoryError) {
    switch (error.kind) {
      case 'offline':
        return { title: "You're offline", body: 'Check your connection and try again. Nothing was sent.' };
      case 'network':
        return { title: "Couldn't reach MedT", body: 'The connection dropped. Nothing was sent. Please try again.' };
      case 'rate_limited':
        return { title: 'Please wait a moment', body: error.message };
      case 'unauthorized':
        return { title: 'Please sign in again', body: 'Your session has ended.' };
      case 'not_found':
        return { title: 'Not found', body: 'This item is no longer available, or you do not have access to it.' };
      default:
        return { title: 'Something went wrong', body: error.message };
    }
  }
  return { title: 'Something went wrong', body: 'Please try again. If it keeps happening, contact your coordinator.' };
}
