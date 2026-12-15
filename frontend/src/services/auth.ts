import axios from 'axios';

export type Role = 'ADMINISTRATEUR' | 'GESTIONNAIRE' | 'CHAUFFEUR' | 'VOYAGEUR';

export interface AuthResponse {
  token: string;
  type: string;
  id: number;
  nom: string;
  email: string;
  role: Role;
}

export interface Credentials {
  email: string;
  motDePasse: string;
}

export const api = axios.create({ baseURL: '/api' });

export async function login(credentials: Credentials): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/login', credentials);
  localStorage.setItem('casabus_auth', JSON.stringify(data));
  return data;
}

export async function register(nom: string, credentials: Credentials): Promise<AuthResponse> {
  const { data } = await api.post<AuthResponse>('/auth/register', { nom, ...credentials });
  localStorage.setItem('casabus_auth', JSON.stringify(data));
  return data;
}

export function getStoredAuth(): AuthResponse | null {
  const raw = localStorage.getItem('casabus_auth');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthResponse;
  } catch {
    localStorage.removeItem('casabus_auth');
    return null;
  }
}

export function logout(): void {
  localStorage.removeItem('casabus_auth');
}

export function getAuthError(error: unknown): string {
  if (axios.isAxiosError(error)) {
    return error.response?.data?.message ?? 'Connexion impossible. Vérifiez vos identifiants.';
  }
  return 'Une erreur inattendue est survenue.';
}

api.interceptors.request.use((config) => {
  const auth = getStoredAuth();
  if (auth) config.headers.Authorization = 'Bearer ' + auth.token;
  return config;
});
