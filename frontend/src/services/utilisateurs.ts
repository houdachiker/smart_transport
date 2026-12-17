import { api } from './auth';

export type TypeUtilisateur = 'CHAUFFEUR' | 'VOYAGEUR';
export type RoleUtilisateur = TypeUtilisateur | 'GESTIONNAIRE' | 'ADMINISTRATEUR';

export interface UtilisateurAdmin {
  id: number;
  nom: string;
  email: string;
  type: RoleUtilisateur;
  telephone?: string;
  busId?: number;
  immatriculationBus?: string;
}

export interface UtilisateurPayload {
  nom: string;
  email: string;
  motDePasse?: string;
  type: RoleUtilisateur;
  telephone?: string;
  busId?: number;
}

interface UtilisateurApi extends Omit<UtilisateurAdmin, 'type'> {
  role: RoleUtilisateur;
}

function depuisApi({ role, ...utilisateur }: UtilisateurApi): UtilisateurAdmin {
  return { ...utilisateur, type: role };
}

export async function fetchUtilisateurs() {
  const { data } = await api.get<UtilisateurApi[]>('/utilisateurs');
  return data.map(depuisApi);
}

export async function createUtilisateur(payload: Required<Pick<UtilisateurPayload, 'nom' | 'email' | 'motDePasse' | 'type'>> & Omit<UtilisateurPayload, 'nom' | 'email' | 'motDePasse' | 'type'>) {
  return depuisApi((await api.post<UtilisateurApi>('/utilisateurs', { ...payload, role: payload.type })).data);
}

export async function updateUtilisateur(id: number, payload: UtilisateurPayload) {
  return depuisApi((await api.put<UtilisateurApi>(`/utilisateurs/${id}`, { ...payload, role: payload.type })).data);
}

export async function deleteUtilisateur(id: number) {
  await api.delete(`/utilisateurs/${id}`);
}
