import { useCallback, useEffect, useRef, useState } from 'react';
import { Bus, Check, Clock3, Layers } from 'lucide-react';
import {
  Alerte,
  fetchRegroupements,
  PeriodeRegroupement,
  resolveRegroupement,
  StatutRegroupement,
} from '../../services/operations';
import { Entete } from './ui';
import { DonneesAdmin } from './useDonneesAdmin';

export function PageRegroupements({ d, allerA }: { d: DonneesAdmin; allerA: (page: string) => void }) {
  const [periode, setPeriode] = useState<PeriodeRegroupement>('24h');
  const [statut, setStatut] = useState<StatutRegroupement>('EN_COURS');
  const [liste, setListe] = useState<Alerte[]>([]);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');
  const [resolvingId, setResolvingId] = useState<number | null>(null);
  const requeteId = useRef(0);

  const charger = useCallback(async () => {
    const id = ++requeteId.current;
    setChargement(true);
    try {
      const resultats = await fetchRegroupements(periode, statut);
      if (id === requeteId.current) {
        setListe(resultats);
        setErreur('');
      }
    } catch {
      if (id === requeteId.current) setErreur('Impossible de charger les regroupements. Réessayez.');
    } finally {
      if (id === requeteId.current) setChargement(false);
    }
  }, [periode, statut]);

  useEffect(() => {
    void charger();
  }, [charger]);

  async function resoudre(id: number) {
    setResolvingId(id);
    setErreur('');
    try {
      await resolveRegroupement(id);
      setListe((actuels) => actuels.map((alerte) => alerte.id === id ? { ...alerte, traitee: true } : alerte));
      await d.recharger();
      await charger();
    } catch {
      setErreur('Impossible de résoudre ce regroupement. Vérifiez votre connexion et réessayez.');
    } finally {
      setResolvingId(null);
    }
  }

  const nomBus = (id?: number) => id == null
    ? 'Bus non précisé'
    : d.positions.find((position) => position.busId === id)?.immatriculation ?? `Bus #${id}`;

  return <>
    <Entete titre="Regroupements" sous="Bus de la même ligne trop proches les uns des autres" />
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-3 shadow-sm">
      <div className="flex flex-wrap gap-2">
        {([
          ['EN_COURS', 'En cours'],
          ['RESOLUS', 'Résolus'],
        ] as const).map(([value, label]) => (
          <button key={value} onClick={() => setStatut(value)}
            className={`rounded-full px-4 py-2 text-sm font-bold ${statut === value ? 'bg-[#14213D] text-white' : 'text-[#14213D] hover:bg-slate-100'}`}>
            {label}
          </button>
        ))}
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold text-slate-600">
        <Clock3 size={16} />
        Période
        <select value={periode} onChange={(event) => setPeriode(event.target.value as PeriodeRegroupement)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-[#14213D]">
          <option value="24h">24 h</option>
          <option value="1mois">1 mois</option>
          <option value="1an">1 an</option>
        </select>
      </label>
    </div>
    {erreur && <p role="alert" className="mb-3 rounded-xl bg-[#FDE2E3] p-3 text-sm text-[#B3262B]">{erreur}</p>}
    <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead className="bg-[#14213D] text-xs uppercase tracking-wide text-white">
          <tr>
            <th className="px-4 py-3">Ligne</th>
            <th className="px-4 py-3">Bus concernés</th>
            <th className="px-4 py-3">Heure</th>
            <th className="px-4 py-3">Écart</th>
            <th className="px-4 py-3">Statut</th>
            <th className="px-4 py-3">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {liste.map((alerte) => (
            <tr key={alerte.id} className="hover:bg-slate-50">
              <td className="whitespace-nowrap px-4 py-3 font-extrabold">Ligne {alerte.ligneNumero}</td>
              <td className="px-4 py-3">
                <span className="flex items-center gap-2"><Bus size={15} className="shrink-0 text-[#F5C518]" />
                  {nomBus(alerte.busId)}
                  {alerte.busSecondId != null && <> · {nomBus(alerte.busSecondId)}</>}
                </span>
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                {new Date(alerte.dateCreation).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}
              </td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                {alerte.ecartMinutes == null ? '—' : `${alerte.ecartMinutes.toFixed(1)} min`}
              </td>
              <td className="px-4 py-3">
                <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${
                  alerte.traitee ? 'bg-[#E3F5EC] text-[#1F6F4F]' : 'bg-[#FFF0D6] text-[#9A6700]'
                }`}>
                  {alerte.traitee && <Check size={13} />}
                  {alerte.traitee ? 'Résolu' : 'En cours'}
                </span>
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                <div className="flex items-center gap-2">
                  <button onClick={() => allerA('carte')}
                    className="rounded-full border border-[#14213D] px-3 py-1.5 text-xs font-bold text-[#14213D] hover:bg-slate-100">
                    Carte
                  </button>
                  {!alerte.traitee && (
                    <button onClick={() => void resoudre(alerte.id)} disabled={resolvingId === alerte.id}
                      className="rounded-full bg-[#F5C518] px-3 py-1.5 text-xs font-bold text-[#14213D] hover:bg-yellow-400 disabled:opacity-50">
                      {resolvingId === alerte.id ? 'En cours…' : 'Marquer résolu'}
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {chargement && <p className="p-6 text-center text-sm text-slate-500">Chargement…</p>}
      {!chargement && liste.length === 0 && <p className="p-8 text-center text-sm text-slate-500">
        <Layers size={20} className="mx-auto mb-2 text-slate-400" />
        Aucun regroupement pour ces filtres.
      </p>}
    </div>
  </>;
}
