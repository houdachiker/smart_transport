export type LineType = 'BUS' | 'TRAM' | 'METRO';

export interface Line {
  id: number;
  name: string;
  color: string;
  type: LineType;
  active: boolean;
}

export interface Stop {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  lineId: number;
}

export interface RouteItem {
  id: number;
  originStopId: number;
  destinationStopId: number;
  distance: number;
  estimatedDuration: number;
}

export interface Trip {
  id?: number;
  lineId: number;
  departureStopId: number;
  arrivalStopId: number;
  departureTime: string;
  arrivalTime: string;
  passengerCount: number;
}

export interface EtaResponse {
  stopId: number;
  stopName: string;
  lineId: number;
  lineName: string;
  estimatedArrivalMinutes: number;
  confidence: number; // 0 to 1 or 0 to 100
}
