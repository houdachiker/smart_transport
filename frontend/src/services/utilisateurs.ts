import { api } from './auth';

export type TypeUtilisateur = 'CHAUFFEUR' | 'VOYAGEUR';

export interface UtilisateurAdmin {
  id: number;
  nom: string;
  email: string;
  type: TypeUtilisateur;
  telephone?: string;
  busId?: number;
  immatriculationBus?: string;
}

export interface UtilisateurPayload {
  nom: string;
  email: string;
  motDePasse?: string;
  type: TypeUtilisateur;
  telephone?: string;
  busId?: number;
}

export async function fetchUtilisateurs() {
  const { data } = await api.get<Array<UtilisateurAdmin & { role: TypeUtilisateur }>>('/utilisateurs');
  return data.map(({ role, ...utilisateur }) => ({ ...utilisateur, type: role }));
}

export async function createUtilisateur(payload: Required<Pick<UtilisateurPayload, 'nom' | 'email' | 'motDePasse' | 'type'>> & Omit<UtilisateurPayload, 'nom' | 'email' | 'motDePasse' | 'type'>) {
  return (await api.post<UtilisateurAdmin>('/utilisateurs', { ...payload, role: payload.type })).data;
}

export async function updateUtilisateur(id: number, payload: UtilisateurPayload) {
  return (await api.put<UtilisateurAdmin>(`/utilisateurs/${id}`, { ...payload, role: payload.type })).data;
}

export async function deleteUtilisateur(id: number) {
  await api.delete(`/utilisateurs/${id}`);
}
