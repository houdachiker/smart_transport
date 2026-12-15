import { Bus as IconeBus, Gauge, AlertTriangle, Users } from 'lucide-react';
import { CarteReseauAdmin } from './CarteReseauAdmin';
import { Carte, Entete, heure, Legende, niveauRemplissage, Pastille, StatCard, tauxBus } from './ui';
import { DonneesAdmin } from './useDonneesAdmin';

export function PageTableauDeBord({ d, allerA }: { d: DonneesAdmin; allerA: (page: string) => void }) {
  const moyennePonct = d.ponctualite.length
    ? Math.round(d.ponctualite.reduce((s, p) => s + p.tauxPonctualite, 0) / d.ponctualite.length) : null;
  const moyenneRemplissage = d.positions.length
    ? Math.round(d.positions.reduce((s, p) => s + tauxBus(p.nbPassagers, p.capacite), 0) / d.positions.length) : null;
  const actives = d.alertes.filter((a) => !a.traitee);
  const retards = actives.filter((a) => a.type === 'RETARD').length;
  const regroupements = actives.filter((a) => a.type === 'BUNCHING').length;
  const dernierRetard = actives.find((a) => a.type === 'RETARD');
  const date = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

  return <>
    <Entete titre="Tableau de bord" sous={`Ligne ${d.ligneActive?.numero ?? '-'} · ${date}`} />
    <div className="grid grid-cols-4 gap-4">
      <StatCard titre="Ponctualité" valeur={moyennePonct === null ? '–' : `${moyennePonct} %`} sous="Moyenne des lignes" Icone={Gauge} teinte="vert" />
      <StatCard titre="Bus en circulation" valeur={`${d.positions.length} / ${d.bus.length}`} sous="Positions reçues en direct" Icone={IconeBus} teinte="nuit" />
      <StatCard titre="Remplissage moyen" valeur={moyenneRemplissage === null ? '–' : `${moyenneRemplissage} %`} sous="Bus en circulation" Icone={Users} teinte="orange" />
      <StatCard titre="Alertes actives" valeur={String(actives.length)} sous={`${retards} retard · ${regroupements} regroupement`} Icone={AlertTriangle} teinte="rouge" />
    </div>
    <div className="mt-4 grid grid-cols-1 gap-4">
      <Carte>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-extrabold">Carte temps réel</h2>
          <button onClick={() => allerA('carte')} className="rounded-full border px-3 py-1 text-xs font-bold">Plein écran</button>
        </div>
        <CarteReseauAdmin bus={d.positions} alertes={d.alertes} hauteur={460} />
        <div className="mt-3"><Legende /></div>
      </Carte>
      <Carte>
        <h2 className="mb-3 font-extrabold">Flotte en service</h2>
        {d.positions.length === 0 && <p className="text-sm text-slate-500">Aucun bus ne partage sa position pour le moment.</p>}
        {d.positions.slice(0, 5).map((p) => {
          const taux = tauxBus(p.nbPassagers, p.capacite);
          return <div key={p.busId} className="flex items-center justify-between border-b py-3 last:border-0">
            <div><div className="font-bold">{p.immatriculation}</div><div className="text-xs text-slate-500">Ligne {p.ligneNumero ?? '-'} · {Math.round(p.vitesseKmh)} km/h</div></div>
            <Pastille niveau={niveauRemplissage(taux, p.complet)} taux={taux} />
          </div>;
        })}
        {dernierRetard && <div className="mt-3 rounded-2xl bg-[#FFF0D6] p-3 text-sm">
          <div className="font-bold">Dernier retard</div>
          <div className="text-slate-700">{heure(dernierRetard.dateCreation)} · {dernierRetard.message}</div>
        </div>}
      </Carte>
    </div>
  </>;
}
