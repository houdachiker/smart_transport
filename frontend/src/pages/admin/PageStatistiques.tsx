import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, Bus as IconeBus, Gauge, Layers, Lightbulb } from 'lucide-react';
import { Carte, couleurNiveau, Entete, Legende, niveauRemplissage, StatCard } from './ui';
import { DonneesAdmin } from './useDonneesAdmin';

const typesReco: Record<string, string> = {
  AUGMENTER_FREQUENCE: 'Augmenter la fréquence',
  REDUIRE_FREQUENCE: "Réduire l'offre",
  AJUSTER_HORAIRES: 'Ajuster les horaires',
};

export function PageStatistiques({ d, allerA }: { d: DonneesAdmin; allerA: (page: string) => void }) {
  const parHeure = new Map<number, { somme: number; n: number }>();
  d.frequentation.forEach((f) => {
    const e = parHeure.get(f.heure) ?? { somme: 0, n: 0 };
    e.somme += f.occupationMoyenne;
    e.n += 1;
    parHeure.set(f.heure, e);
  });
  const brut = [...parHeure.entries()].sort((a, b) => a[0] - b[0])
    .map(([h, e]) => ({ heure: `${String(h).padStart(2, '0')}h`, valeur: e.somme / e.n }));
  const echelle = Math.max(0, ...brut.map((b) => b.valeur)) <= 1.5 ? 100 : 1;
  const donnees = brut.map((b) => ({ heure: b.heure, valeur: Math.round(b.valeur * echelle) }));

  const moyennePonct = d.ponctualite.length
    ? Math.round(d.ponctualite.reduce((s, p) => s + p.tauxPonctualite, 0) / d.ponctualite.length) : null;
  const regroupement = d.alertes.find((a) => a.type === 'BUNCHING' && !a.traitee);

  return <>
    <Entete titre="Statistiques" sous={`Ligne ${d.ligneActive?.numero ?? '-'} · données d'exploitation`} />
    <div className="grid grid-cols-3 gap-4">
      <StatCard titre="Ponctualité" valeur={moyennePonct === null ? '–' : `${moyennePonct} %`} sous="Objectif 90 %" Icone={Gauge} teinte="vert" />
      <StatCard titre="Bus en circulation" valeur={String(d.positions.length)} sous={`Sur ${d.bus.length} bus affectés`} Icone={IconeBus} teinte="nuit" />
      <StatCard titre="Alertes" valeur={String(d.alertes.length)} sous="Retards et regroupements" Icone={AlertTriangle} teinte="rouge" />
    </div>
    <div className="mt-4 grid grid-cols-[1.6fr_1fr] gap-4">
      <Carte>
        <div className="mb-3 flex items-center justify-between"><h2 className="font-extrabold">Remplissage par heure</h2><Legende /></div>
        {donnees.length === 0
          ? <p className="py-10 text-center text-sm text-slate-500">Les données de fréquentation apparaîtront après l'agrégation.</p>
          : <ResponsiveContainer width="100%" height={320}>
            <BarChart data={donnees}>
              <CartesianGrid vertical={false} stroke="#E8EAF0" />
              <XAxis dataKey="heure" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} tickFormatter={(v) => `${String(v)} %`} tick={{ fontSize: 11 }} />
              <Tooltip formatter={(v) => `${String(v)} %`} />
              <Bar dataKey="valeur" radius={[6, 6, 0, 0]}>
                {donnees.map((x) => <Cell key={x.heure} fill={couleurNiveau[niveauRemplissage(x.valeur)]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>}
      </Carte>
      <div className="space-y-4">
        <Carte>
          <h2 className="mb-3 font-extrabold">Recommandations</h2>
          {d.recommandations.length === 0 && <p className="text-sm text-slate-500">Aucune recommandation pour le moment.</p>}
          <div className="space-y-3">
            {d.recommandations.slice(0, 3).map((r, i) => (
              <div key={r.id} className="flex gap-3 rounded-2xl border p-3">
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${i === 0 ? 'bg-[#F5C518]' : 'bg-[#EAEEF7]'}`}><Lightbulb size={15} /></span>
                <div className="text-sm"><div className="font-bold">{typesReco[r.type] ?? r.type} · {r.trancheHoraire}</div><div className="text-slate-600">{r.description}</div></div>
              </div>
            ))}
          </div>
        </Carte>
        {regroupement && (
          <section className="overflow-hidden rounded-3xl bg-white shadow-sm">
            <div className="flex items-center gap-2 bg-[#FDE2E3] px-5 py-3 font-extrabold"><Layers size={17} className="text-[#E5484D]" /> Regroupement détecté</div>
            <div className="p-5 text-sm"><div className="font-extrabold">Ligne {regroupement.ligneNumero}</div><p className="my-2 text-slate-600">{regroupement.message}</p>
              <button onClick={() => allerA('carte')} className="h-11 w-full rounded-full bg-[#F5C518] font-bold">Voir sur la carte</button></div>
          </section>
        )}
      </div>
    </div>
  </>;
}
