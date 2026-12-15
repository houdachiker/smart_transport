import { CarteReseauAdmin } from './CarteReseauAdmin';
import { Carte, couleurNiveau, Entete, Legende, niveauRemplissage, Pastille, tauxBus } from './ui';
import { DonneesAdmin } from './useDonneesAdmin';

export function PageCarteTempsReel({ d }: { d: DonneesAdmin }) {
  const premier = d.arrets[0]?.nom;
  const dernier = d.arrets[d.arrets.length - 1]?.nom;
  return <>
    <Entete titre="Carte temps réel" sous={d.ligneActive ? `Ligne ${d.ligneActive.numero} · ${premier ?? ''} ↔ ${dernier ?? ''}` : undefined} droite={<Legende />} />
    <div className="grid grid-cols-[1fr_300px] gap-4">
      <CarteReseauAdmin bus={d.positions} alertes={d.alertes} hauteur={620} />
      <Carte>
        <h2 className="mb-3 font-extrabold">Bus en ligne</h2>
        <div className="space-y-3">
          {d.positions.map((p) => {
            const taux = tauxBus(p.nbPassagers, p.capacite);
            const niveau = niveauRemplissage(taux, p.complet);
            return <div key={p.busId} className="rounded-2xl border p-3">
              <div className="flex items-center justify-between"><strong>{p.immatriculation}</strong><Pastille niveau={niveau} /></div>
              <div className="mt-1 text-xs text-slate-500">Ligne {p.ligneNumero ?? '-'} · {p.nbPassagers}/{p.capacite} passagers</div>
              <div className="mt-2 h-1.5 rounded bg-slate-200"><div className="h-1.5 rounded" style={{ width: `${Math.min(100, taux)}%`, background: couleurNiveau[niveau] }} /></div>
            </div>;
          })}
          {d.positions.length === 0 && <p className="text-sm text-slate-500">Aucun bus en ligne.</p>}
        </div>
      </Carte>
    </div>
  </>;
}
