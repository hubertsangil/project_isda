/** What History and Survey detail need from the phone. Injectable for tests. */
import { getDatabase } from '../../services/database';
import { removeSurveyPhoto } from '../../services/capture/photoStore';
import {
  deleteSurvey,
  dismissSupersededNotes,
  getSurveyDetail,
  isPhotoReferenced,
  listSurveyPage,
  updateSurveyNotes,
  type DeleteOutcome,
  type NotesUpdate,
  type SurveyDetail,
  type SurveyPage,
} from '../../services/surveyHistory';

export interface HistoryApi {
  listPage(ownerUid: string, offset: number): Promise<SurveyPage>;
  getDetail(ownerUid: string, surveyId: string): Promise<SurveyDetail | null>;
  saveNotes(ownerUid: string, surveyId: string, notes: string): Promise<NotesUpdate>;
  dismissSuperseded(ownerUid: string, surveyId: string): Promise<void>;
  remove(ownerUid: string, surveyId: string, backupEverEnabled: boolean): Promise<DeleteOutcome>;
}

export const defaultHistoryApi: HistoryApi = {
  async listPage(ownerUid, offset) {
    return listSurveyPage(await getDatabase(), ownerUid, { offset });
  },
  async getDetail(ownerUid, surveyId) {
    return getSurveyDetail(await getDatabase(), ownerUid, surveyId);
  },
  async saveNotes(ownerUid, surveyId, notes) {
    return updateSurveyNotes(await getDatabase(), ownerUid, surveyId, notes);
  },
  async dismissSuperseded(ownerUid, surveyId) {
    return dismissSupersededNotes(await getDatabase(), ownerUid, surveyId);
  },
  async remove(ownerUid, surveyId, backupEverEnabled) {
    const db = await getDatabase();
    const outcome = await deleteSurvey(db, ownerUid, surveyId, { backupEverEnabled });
    // The survey is gone either way; a photo left behind is swept at next launch.
    if (outcome.status === 'deleted' && outcome.photoUri) {
      const shared = await isPhotoReferenced(db, outcome.photoUri).catch(() => true);
      if (!shared) await removeSurveyPhoto(outcome.photoUri, surveyId).catch(() => false);
    }
    return outcome;
  },
};
