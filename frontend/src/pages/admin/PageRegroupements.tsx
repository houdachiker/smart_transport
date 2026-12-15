import { Layers, MapPin } from 'lucide-react';
import { markAlertHandled } from '../../services/operations';
import { Carte, Entete, heure } from './ui';
import { DonneesAdmin } from './useDonneesAdmin';

export function PageRegroupements({ d, allerA }: { d: DonneesAdmin; allerA: (page: string) => void }) {
  const liste = d.alertes.filter((a) => a.type === 'BUNCHING');
  async function resoudre(id: number) {
    await markAlertHandled(id);
    await d.recharger();
  }
  return <>
    <Entete titre="Regroupements" sous="Bus de la même ligne trop proches les uns des autres" />
    <div className="grid grid-cols-2 gap-4">
      {liste.map((a) => (
        <Carte key={a.id}>
          <div className="flex items-start justify-between">
            <span className={`flex h-10 w-10 items-center justify-center rounded-full ${a.traitee ? 'bg-[#E3F5EC] text-[#2F9E6E]' : 'bg-[#FDE2E3] text-[#E5484D]'}`}><Layers size={18} /></span>
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${a.traitee ? 'bg-[#E3F5EC] text-[#1F6F4F]' : 'bg-[#FDE2E3] text-[#B3262B]'}`}>{a.traitee ? 'Résolu' : 'En cours'}</span>
          </div>
          <h2 className="mt-3 text-lg font-extrabold">Ligne {a.ligneNumero}</h2>
          <p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><MapPin size={13} /> détecté à {heure(a.dateCreation)}</p>
          <p className="mt-3 rounded-2xl bg-[#EAEEF7] px-3 py-2 text-sm">{a.message}</p>
          <div className="mt-4 flex gap-2">
            <button onClick={() => allerA('carte')} className={`rounded-full px-4 py-2 text-xs font-bold ${a.traitee ? 'border' : 'bg-[#F5C518]'}`}>Voir sur la carte</button>
            {!a.traitee && <button onClick={() => void resoudre(a.id)} className="rounded-full border px-4 py-2 text-xs font-bold">Marquer résolu</button>}
          </div>
        </Carte>
      ))}
    </div>
    {liste.length === 0 && <p className="text-sm text-slate-500">Aucun regroupement détecté.</p>}
  </>;
}
