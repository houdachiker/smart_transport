import { api } from './auth';

export interface Ligne {
  id: number;
  numero: string;
  nom: string;
  actif: boolean;
  frequenceTheoriqueMin: number;
  stationIds: number[];
}

export interface Station {
  id: number;
  nom: string;
  latitude: number;
  longitude: number;
  quartier?: string;
}

export interface Bus {
  id: number;
  immatriculation: string;
  capacite: number;
  nbPassagers: number;
  complet: boolean;
  ligneId?: number;
  ligneNumero?: string;
}

export async function fetchNetwork() {
  const [lines, stations, buses] = await Promise.all([
    api.get<Ligne[]>('/lignes'),
    api.get<Station[]>('/stations'),
    api.get<Bus[]>('/bus'),
  ]);
  return { lines: lines.data, stations: stations.data, buses: buses.data };
}

export async function createLine(payload: Omit<Ligne, 'id' | 'stationIds'>) {
  return (await api.post<Ligne>('/lignes', payload)).data;
}

export async function createStation(payload: Omit<Station, 'id'>) {
  return (await api.post<Station>('/stations', payload)).data;
}

export async function deleteLine(id: number) {
  await api.delete(`/lignes/${id}`);
}

export async function deleteStation(id: number) {
  await api.delete(`/stations/${id}`);
}

export async function deleteBus(id: number) {
  await api.delete(`/bus/${id}`);
}

export async function createBus(payload: {
  immatriculation: string;
  capacite: number;
  nbPassagers: number;
  complet: boolean;
  ligneId: number;
}) {
  return (await api.post<Bus>('/bus', payload)).data;
}
