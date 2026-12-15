import { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

export const NUIT = '#14213D';
export type Niveau = 'libre' | 'presque' | 'complet';

export function tauxBus(passagers: number, capacite: number): number {
  return capacite ? Math.round((passagers / capacite) * 100) : 0;
}

export function niveauRemplissage(taux: number, complet = false): Niveau {
  if (complet || taux >= 90) return 'complet';
  if (taux >= 70) return 'presque';
  return 'libre';
}

export const couleurNiveau: Record<Niveau, string> = { libre: '#2F9E6E', presque: '#F59E0B', complet: '#E5484D' };
const stylePastille: Record<Niveau, string> = {
  libre: 'bg-[#E3F5EC] text-[#1F6F4F]',
  presque: 'bg-[#FFF0D6] text-[#B45309]',
  complet: 'bg-[#FDE2E3] text-[#B3262B]',
};
const libelle: Record<Niveau, string> = { libre: 'Places disponibles', presque: 'Presque plein', complet: 'Complet' };

export function Pastille({ niveau, taux }: { niveau: Niveau; taux?: number }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${stylePastille[niveau]}`}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: couleurNiveau[niveau] }} />
      {libelle[niveau]}{taux !== undefined ? ` · ${taux} %` : ''}
    </span>
  );
}

export function Legende() {
  return (
    <div className="flex gap-4 text-xs text-slate-600">
      {(['libre', 'presque', 'complet'] as Niveau[]).map((n) => (
        <span key={n} className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full" style={{ background: couleurNiveau[n] }} />{libelle[n]}
        </span>
      ))}
    </div>
  );
}

export function Carte({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-3xl bg-white p-5 shadow-sm ${className}`}>{children}</section>;
}

export function Entete({ titre, sous, droite }: { titre: string; sous?: string; droite?: ReactNode }) {
  return (
    <div className="mb-6 flex items-start justify-between gap-4">
      <div>
        <h1 className="text-3xl font-extrabold text-[#14213D]">{titre}</h1>
        {sous && <p className="mt-1 text-sm text-slate-500">{sous}</p>}
      </div>
      {droite}
    </div>
  );
}

const teintes = {
  vert: 'bg-[#E3F5EC] text-[#2F9E6E]',
  nuit: 'bg-[#14213D] text-white',
  orange: 'bg-[#FFF0D6] text-[#F59E0B]',
  rouge: 'bg-[#FDE2E3] text-[#E5484D]',
};

export function StatCard({ titre, valeur, sous, Icone, teinte }: {
  titre: string; valeur: string; sous?: string; Icone: LucideIcon; teinte: keyof typeof teintes;
}) {
  return (
    <Carte>
      <div className="flex items-start justify-between">
        <span className="text-sm font-semibold text-slate-600">{titre}</span>
        <span className={`flex h-9 w-9 items-center justify-center rounded-full ${teintes[teinte]}`}><Icone size={17} /></span>
      </div>
      <div className="mt-2 text-4xl font-extrabold text-[#14213D]">{valeur}</div>
      {sous && <div className="mt-1 text-xs text-slate-500">{sous}</div>}
    </Carte>
  );
}

export function heure(iso: string): string {
  return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}
