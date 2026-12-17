import { api } from './auth';

export interface Punctualite { ligneId: number; numero: string; totalPassages: number; passagesPonctuels: number; tauxPonctualite: number; }
export interface Alerte {
  id: number;
  type: string;
  ligneId: number;
  ligneNumero: string;
  busId?: number;
  busSecondId?: number;
  ecartMinutes?: number;
  message: string;
  dateCreation: string;
  traitee: boolean;
}
export type PeriodeRegroupement = '24h' | '1mois' | '1an';
export type StatutRegroupement = 'EN_COURS' | 'RESOLUS';
export interface Frequentation { ligneId: number; ligneNumero: string; heure: number; passages: number; passagers: number; occupationMoyenne: number; }
export interface RemplissageHoraire { heure: number; tauxMoyen: number; }
export interface Recommandation {
  id: number; ligneId: number; ligneNumero: string; trancheHoraire: string;
  type: string; description: string; dateCreation: string; busId?: number; immatriculation?: string;
}

export async function fetchOperations() {
  const [punctualite, alertes, frequentation, remplissageHoraire, recommandations] = await Promise.all([
    api.get<Punctualite[]>('/gestion/ponctualite'),
    api.get<Alerte[]>('/gestion/alertes'),
    api.get<Frequentation[]>('/gestion/frequentation'),
    api.get<RemplissageHoraire[]>('/gestion/remplissage-horaire'),
    api.get<Recommandation[]>('/gestion/recommandations'),
  ]);
  return {
    punctualite: punctualite.data,
    alertes: alertes.data,
    frequentation: frequentation.data,
    remplissageHoraire: remplissageHoraire.data,
    recommandations: recommandations.data,
  };
}

export async function markAlertHandled(id: number) {
  await api.patch(`/gestion/alertes/${id}/traitee`);
}

export async function fetchRegroupements(
  periode: PeriodeRegroupement,
  statut: StatutRegroupement,
): Promise<Alerte[]> {
  return (await api.get<Alerte[]>('/gestion/regroupements', { params: { periode, statut } })).data;
}

export async function resolveRegroupement(id: number): Promise<void> {
  await api.put(`/gestion/regroupements/${id}/resolu`);
}

export async function fetchDriverRecommendations(): Promise<Recommandation[]> {
  return (await api.get<Recommandation[]>('/chauffeur/recommandations')).data;
}
