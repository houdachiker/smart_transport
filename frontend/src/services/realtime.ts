import { Client, IMessage } from '@stomp/stompjs';
import { api } from './auth';

export interface BusPosition {
  busId: number;
  immatriculation: string;
  ligneId?: number;
  ligneNumero?: string;
  latitude: number;
  longitude: number;
  vitesseKmh: number;
  nbPassagers: number;
  capacite: number;
  complet: boolean;
  derniereMiseAJour?: string;
}

export interface DriverPositionHistory {
  busId: number;
  immatriculation: string;
  ligneNumero?: string;
  latitude: number;
  longitude: number;
  vitesseKmh: number;
  horodatage: string;
}

export interface Eta {
  stopId: number;
  stopName: string;
  lineId: number;
  lineName: string;
  busId: number;
  immatriculation: string;
  complet: boolean;
  estimatedArrivalMinutes: number;
  confidence: number;
}

export async function fetchBusPositions(): Promise<BusPosition[]> {
  return (await api.get<BusPosition[]>('/bus/positions')).data;
}

export async function fetchDriverBusPosition(): Promise<BusPosition> {
  return (await api.get<BusPosition>('/chauffeur/bus')).data;
}

export async function fetchDriverPositionHistory(depuis: string): Promise<DriverPositionHistory[]> {
  return (await api.get<DriverPositionHistory[]>('/chauffeur/historique', { params: { depuis } })).data;
}

export async function fetchEtas(ligneId: number, stationId: number): Promise<Eta[]> {
  return (await api.get<Eta[]>('/eta', { params: { ligneId, stationId } })).data;
}

export async function updateDriverPosition(payload: {
  busId: number;
  latitude: number;
  longitude: number;
  vitesseKmh: number;
}) {
  return (await api.post<BusPosition>('/chauffeur/position', payload)).data;
}

export async function updateBusFullStatus(busId: number, complet: boolean) {
  return (await api.post<BusPosition>('/chauffeur/bus-complet', null, { params: { busId, complet } })).data;
}

export function subscribeToBuses(onPosition: (position: BusPosition) => void): () => void {
  const client = new Client({
    brokerURL: `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws`,
    reconnectDelay: 5000,
    onConnect: () => client.subscribe('/topic/bus', (message: IMessage) => {
      onPosition(JSON.parse(message.body) as BusPosition);
    }),
  });
  client.activate();
  return () => { void client.deactivate(); };
}

export function subscribeToNotifications(token: string, onMessage: (message: string) => void): () => void {
  const client = new Client({
    brokerURL: `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws`,
    connectHeaders: { Authorization: `Bearer ${token}` },
    reconnectDelay: 5000,
    onConnect: () => client.subscribe('/user/queue/notifications', (message: IMessage) => {
      onMessage(message.body);
    }),
  });
  client.activate();
  return () => { void client.deactivate(); };
}
