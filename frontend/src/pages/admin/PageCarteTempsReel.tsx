import { useState } from 'react';
import { CarteReseauAdmin } from './CarteReseauAdmin';
import { Carte, couleurNiveau, Entete, Legende, niveauRemplissage, Pastille, tauxBus } from './ui';
import { DonneesAdmin } from './useDonneesAdmin';

export function PageCarteTempsReel({ d }: { d: DonneesAdmin }) {
  const [busSelectionneId, setBusSelectionneId] = useState<number>();
  const premier = d.arrets[0]?.nom;
  const dernier = d.arrets[d.arrets.length - 1]?.nom;
  return <>
    <Entete titre="Carte temps réel" sous={d.ligneActive ? `Ligne ${d.ligneActive.numero} · ${premier ?? ''} ↔ ${dernier ?? ''}` : undefined} droite={<Legende />} />
    <div className="grid grid-cols-[1fr_300px] gap-4">
      <CarteReseauAdmin bus={d.positions} alertes={d.alertes} hauteur={620} busSelectionneId={busSelectionneId} />
      <Carte className="max-h-[620px] overflow-hidden">
        <h2 className="mb-3 font-extrabold">Bus en ligne <span className="ml-1 text-xs font-medium text-slate-500">{d.positions.length}</span></h2>
        <div className="max-h-[560px] space-y-2 overflow-y-auto pr-1">
          {d.positions.map((p) => {
            const taux = tauxBus(p.nbPassagers, p.capacite);
            const niveau = niveauRemplissage(taux, p.complet);
            return <button key={p.busId} type="button" onClick={() => setBusSelectionneId(p.busId)}
              aria-pressed={busSelectionneId === p.busId}
              className={`w-full rounded-xl border p-2.5 text-left transition ${
                busSelectionneId === p.busId ? 'border-[#F5C518] bg-[#FFF9DB]' : 'border-slate-200 hover:border-[#14213D]/30 hover:bg-slate-50'
              }`}>
              <div className="flex items-center justify-between gap-2">
                <strong className="text-sm">{p.immatriculation}</strong>
                <Pastille niveau={niveau} />
              </div>
              <div className="mt-1 text-xs text-slate-500">Ligne {p.ligneNumero ?? '-'} · {p.nbPassagers}/{p.capacite} passagers</div>
              <div className="mt-2 h-1 rounded-full bg-slate-200">
                <div className="h-1 rounded-full" style={{ width: `${Math.min(100, taux)}%`, background: couleurNiveau[niveau] }} />
              </div>
            </button>;
          })}
          {d.positions.length === 0 && <p className="text-sm text-slate-500">Aucun bus en ligne.</p>}
        </div>
      </Carte>
    </div>
  </>;
}
