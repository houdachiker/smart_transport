import { FormEvent, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { api, getAuthError } from '../../services/auth';
import { createBus, createLine, createStation, deleteBus, deleteLine, deleteStation } from '../../services/network';
import { Carte, Entete } from './ui';
import { DonneesAdmin } from './useDonneesAdmin';

type Onglet = 'lignes' | 'stations' | 'bus';
type Champ = { cle: string; label: string; type?: 'text' | 'number' | 'select'; options?: { valeur: string; texte: string }[] };
type Valeurs = Record<string, string>;

function Fenetre({ titre, champs, initial, onClose, onValider }: {
  titre: string; champs: Champ[]; initial: Valeurs; onClose: () => void; onValider: (v: Valeurs) => Promise<void>;
}) {
  const [v, setV] = useState<Valeurs>(initial);
  const [erreur, setErreur] = useState('');
  async function envoyer(e: FormEvent) {
    e.preventDefault();
    try { await onValider(v); onClose(); } catch (err) { setErreur(getAuthError(err)); }
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <form onSubmit={(e) => void envoyer(e)} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
        <h2 className="mb-4 text-lg font-extrabold">{titre}</h2>
        <div className="space-y-3">
          {champs.map((c) => (
            <label key={c.cle} className="block text-xs font-semibold text-slate-600">{c.label}
              {c.type === 'select'
                ? <select className="mt-1 h-11 w-full rounded-xl border px-3 text-sm text-[#14213D]" value={v[c.cle] ?? ''} onChange={(e) => setV({ ...v, [c.cle]: e.target.value })}>
                  {c.options?.map((o) => <option key={o.valeur} value={o.valeur}>{o.texte}</option>)}
                </select>
                : <input required={c.cle !== 'quartier'} type={c.type ?? 'text'} step="any" className="mt-1 h-11 w-full rounded-xl border px-3 text-sm text-[#14213D]" value={v[c.cle] ?? ''} onChange={(e) => setV({ ...v, [c.cle]: e.target.value })} />}
            </label>
          ))}
        </div>
        {erreur && <p role="alert" className="mt-3 text-sm text-[#B3262B]">{erreur}</p>}
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="h-11 rounded-full border px-5 text-sm font-bold">Annuler</button>
          <button className="h-11 rounded-full bg-[#F5C518] px-5 text-sm font-bold">Enregistrer</button>
        </div>
      </form>
    </div>
  );
}

type Edition = { onglet: Onglet; id?: number } | null;

export function PageGererReseau({ d }: { d: DonneesAdmin }) {
  const [onglet, setOnglet] = useState<Onglet>('lignes');
  const [edition, setEdition] = useState<Edition>(null);
  const [erreur, setErreur] = useState('');

  const optionsLignes = d.lignes.map((l) => ({ valeur: String(l.id), texte: `Ligne ${l.numero}` }));
  const champsLigne: Champ[] = [
    { cle: 'numero', label: 'Numéro' }, { cle: 'nom', label: 'Itinéraire (nom)' },
    { cle: 'frequenceTheoriqueMin', label: 'Fréquence (min)', type: 'number' },
    { cle: 'actif', label: 'Statut', type: 'select', options: [{ valeur: 'true', texte: 'Active' }, { valeur: 'false', texte: 'Inactive' }] },
  ];
  const champsStation: Champ[] = [
    { cle: 'nom', label: 'Nom' }, { cle: 'quartier', label: 'Quartier' },
    { cle: 'latitude', label: 'Latitude', type: 'number' }, { cle: 'longitude', label: 'Longitude', type: 'number' },
  ];
  const champsBus: Champ[] = [
    { cle: 'immatriculation', label: 'Immatriculation' }, { cle: 'capacite', label: 'Capacité', type: 'number' },
    { cle: 'nbPassagers', label: 'Passagers à bord', type: 'number' },
    { cle: 'ligneId', label: 'Ligne', type: 'select', options: optionsLignes },
  ];

  async function supprimer(texte: string, action: () => Promise<void>) {
    if (!window.confirm(texte)) return;
    try { await action(); await d.recharger(); } catch (e) { setErreur(getAuthError(e)); }
  }

  function formulaire(): { titre: string; champs: Champ[]; initial: Valeurs; valider: (v: Valeurs) => Promise<void> } | null {
    if (!edition) return null;
    const { id } = edition;
    if (edition.onglet === 'lignes') {
      const l = d.lignes.find((x) => x.id === id);
      return {
        titre: id ? 'Modifier la ligne' : 'Ajouter une ligne', champs: champsLigne,
        initial: { numero: l?.numero ?? '', nom: l?.nom ?? '', frequenceTheoriqueMin: String(l?.frequenceTheoriqueMin ?? 12), actif: String(l?.actif ?? true) },
        valider: async (v) => {
          const corps = { numero: v.numero, nom: v.nom, actif: v.actif === 'true', frequenceTheoriqueMin: Number(v.frequenceTheoriqueMin) };
          if (id) await api.put(`/lignes/${id}`, corps); else await createLine(corps);
          await d.recharger();
        },
      };
    }
    if (edition.onglet === 'stations') {
      const s = d.stations.find((x) => x.id === id);
      return {
        titre: id ? 'Modifier la station' : 'Ajouter une station',
        champs: id ? champsStation : [...champsStation, { cle: 'ligneId', label: 'Ajouter à la ligne', type: 'select', options: optionsLignes }],
        initial: { nom: s?.nom ?? '', quartier: s?.quartier ?? '', latitude: String(s?.latitude ?? 33.5731), longitude: String(s?.longitude ?? -7.5898), ligneId: String(d.ligneActive?.id ?? '') },
        valider: async (v) => {
          const corps = { nom: v.nom, quartier: v.quartier, latitude: Number(v.latitude), longitude: Number(v.longitude) };
          if (id) { await api.put(`/stations/${id}`, corps); } else {
            const nouvelle = await createStation(corps);
            const ligne = d.lignes.find((x) => x.id === Number(v.ligneId));
            if (ligne) {
              const ids = [...ligne.stationIds, nouvelle.id];
              await api.put(`/lignes/${ligne.id}/stations`, ids.map((sid, i) => ({ stationId: sid, ordre: i + 1 })));
            }
          }
          await d.recharger();
        },
      };
    }
    const b = d.bus.find((x) => x.id === id);
    return {
      titre: id ? 'Modifier le bus' : 'Ajouter un bus', champs: champsBus,
      initial: { immatriculation: b?.immatriculation ?? '', capacite: String(b?.capacite ?? 90), nbPassagers: String(b?.nbPassagers ?? 0), ligneId: String(b?.ligneId ?? d.ligneActive?.id ?? '') },
      valider: async (v) => {
        const corps = { immatriculation: v.immatriculation, capacite: Number(v.capacite), nbPassagers: Number(v.nbPassagers), complet: b?.complet ?? false, ligneId: Number(v.ligneId) };
        if (id) await api.put(`/bus/${id}`, corps); else await createBus(corps);
        await d.recharger();
      },
    };
  }

  const f = formulaire();
  const compteurs: Record<Onglet, number> = { lignes: d.lignes.length, stations: d.stations.length, bus: d.bus.length };
  const libelles: Record<Onglet, string> = { lignes: 'Lignes', stations: 'Stations', bus: 'Bus' };
  const ajouter = { lignes: 'Ajouter une ligne', stations: 'Ajouter une station', bus: 'Ajouter un bus' }[onglet];
  const actions = (modifier: () => void, retirer: () => void) => (
    <td className="text-right">
      <button aria-label="Modifier" onClick={modifier} className="p-2"><Pencil size={15} /></button>
      <button aria-label="Supprimer" onClick={retirer} className="p-2 text-[#E5484D]"><Trash2 size={15} /></button>
    </td>
  );

  return <>
    <Entete titre="Gérer le réseau" sous="Lignes, stations et bus de CasaBus" />
    <div className="mb-4 inline-flex rounded-full bg-white p-1 shadow-sm">
      {(['lignes', 'stations', 'bus'] as Onglet[]).map((o) => (
        <button key={o} onClick={() => setOnglet(o)} className={`rounded-full px-4 py-2 text-sm font-bold ${onglet === o ? 'bg-[#14213D] text-white' : 'text-slate-600'}`}>
          {libelles[o]} <span className="ml-1 rounded-full bg-slate-200 px-2 text-xs text-[#14213D]">{compteurs[o]}</span>
        </button>
      ))}
    </div>
    {erreur && <p role="alert" className="mb-3 text-sm text-[#B3262B]">{erreur}</p>}
    <Carte>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-extrabold">{libelles[onglet]}</h2>
        <button onClick={() => setEdition({ onglet })} className="flex items-center gap-2 rounded-full bg-[#F5C518] px-4 py-2 text-sm font-bold"><Plus size={16} />{ajouter}</button>
      </div>
      <table className="w-full text-left text-sm">
        {onglet === 'lignes' && <>
          <thead className="text-slate-500"><tr><th className="py-2">Numéro</th><th>Itinéraire</th><th>Fréquence (min)</th><th>Statut</th><th className="text-right">Actions</th></tr></thead>
          <tbody>{d.lignes.map((l) => <tr key={l.id} className="border-t"><td className="py-3 font-bold">{l.numero}</td><td>{l.nom}</td><td>{l.frequenceTheoriqueMin}</td><td>{l.actif ? 'Active' : 'Inactive'}</td>
            {actions(() => setEdition({ onglet, id: l.id }), () => void supprimer(`Supprimer la ligne ${l.numero} ?`, () => deleteLine(l.id)))}</tr>)}</tbody></>}
        {onglet === 'stations' && <>
          <thead className="text-slate-500"><tr><th className="py-2">Nom</th><th>Quartier</th><th>Ligne</th><th>Ordre</th><th className="text-right">Actions</th></tr></thead>
          <tbody>{d.stations.map((s) => {
            const ligne = d.lignes.find((l) => l.stationIds.includes(s.id));
            return <tr key={s.id} className="border-t"><td className="py-3 font-bold">{s.nom}</td><td>{s.quartier ?? '–'}</td><td>{ligne?.numero ?? '–'}</td><td>{ligne ? ligne.stationIds.indexOf(s.id) + 1 : '–'}</td>
              {actions(() => setEdition({ onglet, id: s.id }), () => void supprimer(`Supprimer la station ${s.nom} ?`, () => deleteStation(s.id)))}</tr>;
          })}</tbody></>}
        {onglet === 'bus' && <>
          <thead className="text-slate-500"><tr><th className="py-2">Immatriculation</th><th>Ligne</th><th>Capacité</th><th>Passagers</th><th>Statut</th><th className="text-right">Actions</th></tr></thead>
          <tbody>{d.bus.map((b) => <tr key={b.id} className="border-t"><td className="py-3 font-bold">{b.immatriculation}</td><td>{b.ligneNumero ?? '–'}</td><td>{b.capacite}</td><td>{b.nbPassagers}</td><td>{b.complet ? 'Complet' : 'En service'}</td>
            {actions(() => setEdition({ onglet, id: b.id }), () => void supprimer(`Supprimer le bus ${b.immatriculation} ?`, () => deleteBus(b.id)))}</tr>)}</tbody></>}
      </table>
    </Carte>
    {f && <Fenetre titre={f.titre} champs={f.champs} initial={f.initial} onClose={() => setEdition(null)} onValider={f.valider} />}
  </>;
}
