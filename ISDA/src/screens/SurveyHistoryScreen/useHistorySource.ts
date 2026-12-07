import { useMemo } from 'react';
import { useAuthState } from '../../app/auth/AuthProvider';
import { getDatabase } from '../../services/database';
import { openSurveyHistorySource, type SurveyHistorySource } from '../../services/surveyHistoryV2';

/**
 * The signed-in account's survey history. A screen given a `source` (tests)
 * uses it as is. MainNavigator is rebuilt on an account switch, so a source
 * never outlives its owner.
 */
export function useHistorySource(injected?: SurveyHistorySource): SurveyHistorySource | null {
  const auth = useAuthState();
  const ownerUid = auth.status === 'signedIn' ? auth.account.userId : null;
  return useMemo(
    () => injected ?? (ownerUid ? openSurveyHistorySource(getDatabase, ownerUid) : null),
    [injected, ownerUid],
  );
}
