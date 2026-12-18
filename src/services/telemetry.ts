
import { apiRequest } from './api';

export interface TrafficPoint {
  label: string;
  inbound: number;
  outbound: number;
}

export const telemetryService = {
  getTraffic(): Promise<TrafficPoint[]> {
    return apiRequest<TrafficPoint[]>(
      '/api/v1/network/traffic'
    );
  }
};
