
import type { LabAlert } from '../data/lab';
import { apiRequest } from './api';

export const alertService = {
  getAll(): Promise<LabAlert[]> {
    return apiRequest<LabAlert[]>(
      '/api/v1/alerts'
    );
  },

  updateState(
    id: string,
    state: LabAlert['state']
  ): Promise<LabAlert> {
    return apiRequest<LabAlert>(
      `/api/v1/alerts/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ state })
      }
    );
  }
};
