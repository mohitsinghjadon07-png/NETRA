
import type { Workstation } from '../data/lab';
import { apiRequest } from './api';

export const deviceService = {
  getAll(): Promise<Workstation[]> {
    return apiRequest<Workstation[]>(
      '/api/v1/devices'
    );
  },

  getById(id: string): Promise<Workstation> {
    return apiRequest<Workstation>(
      `/api/v1/devices/${encodeURIComponent(id)}`
    );
  }
};
