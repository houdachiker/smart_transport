import { FormEvent, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2, Users } from 'lucide-react';
import { getAuthError } from '../../services/auth';
import { Bus } from '../../services/network';
import { createUtilisateur, deleteUtilisateur, fetchUtilisateurs, RoleUtilisateur, TypeUtilisateur, updateUtilisateur, UtilisateurAdmin } from '../../services/utilisateurs';
import { Carte, Entete } from './ui';

type Formulaire = {
  nom: string;
  email: string;
  motDePasse: string;
  type: RoleUtilisateur;
  telephone: string;
  busId: string;
};

const vide: Formulaire = { nom: '', email: '', motDePasse: '', type: 'VOYAGEUR', telephone: '', busId: '' };

export function PageGererUtilisateurs({ bus }: { bus: Bus[] }) {
  const [utilisateurs, setUtilisateurs] = useState<UtilisateurAdmin[]>([]);
  const [formulaire, setFormulaire] = useState<Formulaire>(vide);
  const [edition, setEdition] = useState<UtilisateurAdmin | null>(null);
  const [ouvert, setOuvert] = useState(false);
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState(true);

  async function charger() {
    try { setUtilisateurs(await fetchUtilisateurs()); } catch (e) { setErreur(getAuthError(e)); } finally { setChargement(false); }
  }
  useEffect(() => { void charger(); }, []);

  function ouvrir(utilisateur?: UtilisateurAdmin) {
    setErreur('');
    setEdition(utilisateur ?? null);
    setFormulaire(utilisateur
      ? { nom: utilisateur.nom, email: utilisateur.email, motDePasse: '', type: utilisateur.type, telephone: utilisateur.telephone ?? '', busId: utilisateur.busId ? String(utilisateur.busId) : '' }
      : { ...vide });
    setOuvert(true);
  }

  async function enregistrer(event: FormEvent) {
    event.preventDefault();
    setErreur('');
    try {
      const payload = {
        nom: formulaire.nom,
        email: formulaire.email,
        type: formulaire.type,
        motDePasse: formulaire.motDePasse || undefined,
        telephone: formulaire.type === 'CHAUFFEUR' ? formulaire.telephone || undefined : undefined,
        busId: formulaire.type === 'CHAUFFEUR' && formulaire.busId ? Number(formulaire.busId) : undefined,
      };
      if (edition) await updateUtilisateur(edition.id, payload);
      else if (!formulaire.motDePasse) { setErreur('Le mot de passe est obligatoire à la création.'); return; }
      else await createUtilisateur({ ...payload, motDePasse: formulaire.motDePasse });
      setOuvert(false);
      await charger();
    } catch (e) { setErreur(getAuthError(e)); }
  }

  async function supprimer(utilisateur: UtilisateurAdmin) {
    if (!window.confirm(`Supprimer ${utilisateur.nom} ?`)) return;
    try { await deleteUtilisateur(utilisateur.id); await charger(); } catch (e) { setErreur(getAuthError(e)); }
  }

  const chauffeurs = utilisateurs.filter((u) => u.type === 'CHAUFFEUR').length;
  const voyageurs = utilisateurs.filter((u) => u.type === 'VOYAGEUR').length;
  const libelleType = (type: RoleUtilisateur) => ({
    ADMINISTRATEUR: 'Administrateur',
    GESTIONNAIRE: 'Gestionnaire',
    CHAUFFEUR: 'Chauffeur',
    VOYAGEUR: 'Voyageur',
  })[type];
  return <>
    <Entete titre="Gérer les utilisateurs" sous="Créer, modifier et supprimer les comptes chauffeurs et voyageurs" />
    {erreur && <p role="alert" className="mb-4 rounded-xl bg-[#FDE2E3] p-3 text-sm text-[#B3262B]">{erreur}</p>}
    <div className="mb-5 grid gap-4 sm:grid-cols-3">
      <Carte><div className="flex items-center gap-3"><Users className="text-[#1D63DC]" /><div><strong className="block text-2xl">{utilisateurs.length}</strong><span className="text-xs text-slate-500">Utilisateurs</span></div></div></Carte>
      <Carte><strong className="block text-2xl">{chauffeurs}</strong><span className="text-xs text-slate-500">Chauffeurs</span></Carte>
      <Carte><strong className="block text-2xl">{voyageurs}</strong><span className="text-xs text-slate-500">Voyageurs</span></Carte>
    </div>
    <Carte>
      <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-extrabold">Comptes utilisateurs</h2><button onClick={() => ouvrir()} className="flex items-center gap-2 rounded-full bg-[#F5C518] px-4 py-2 text-sm font-bold"><Plus size={16} />Ajouter un utilisateur</button></div>
      {chargement ? <p className="py-5 text-sm text-slate-500">Chargement...</p> : <div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-sm"><thead className="text-slate-500"><tr><th className="py-2">Nom</th><th>E-mail</th><th>Type</th><th>Téléphone</th><th>Bus affecté</th><th className="text-right">Actions</th></tr></thead><tbody>{utilisateurs.map((u) => <tr key={u.id} className="border-t"><td className="py-3 font-bold">{u.nom}</td><td>{u.email}</td><td><span className={`rounded-full px-2 py-1 text-xs font-bold ${u.type === 'ADMINISTRATEUR' ? 'bg-[#FFF3C4] text-[#765B00]' : u.type === 'GESTIONNAIRE' ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-700'}`}>{libelleType(u.type)}</span></td><td>{u.telephone ?? '–'}</td><td>{u.immatriculationBus ?? '–'}</td><td className="text-right"><button aria-label={`Modifier ${u.nom}`} onClick={() => ouvrir(u)} className="p-2"><Pencil size={15} /></button><button aria-label={`Supprimer ${u.nom}`} onClick={() => void supprimer(u)} className="p-2 text-[#E5484D]"><Trash2 size={15} /></button></td></tr>)}</tbody></table></div>}
    </Carte>
    {ouvert && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"><form onSubmit={(e) => void enregistrer(e)} className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl"><h2 className="mb-4 text-lg font-extrabold">{edition ? 'Modifier l’utilisateur' : 'Ajouter un utilisateur'}</h2><div className="space-y-3"><label className="block text-xs font-semibold text-slate-600">Nom<input required className="mt-1 h-11 w-full rounded-xl border px-3 text-sm" value={formulaire.nom} onChange={(e) => setFormulaire({ ...formulaire, nom: e.target.value })} /></label><label className="block text-xs font-semibold text-slate-600">E-mail<input required type="email" className="mt-1 h-11 w-full rounded-xl border px-3 text-sm" value={formulaire.email} onChange={(e) => setFormulaire({ ...formulaire, email: e.target.value })} /></label><label className="block text-xs font-semibold text-slate-600">Type<select disabled={Boolean(edition)} className="mt-1 h-11 w-full rounded-xl border px-3 text-sm" value={formulaire.type} onChange={(e) => setFormulaire({ ...formulaire, type: e.target.value as TypeUtilisateur })}>{edition && !['VOYAGEUR', 'CHAUFFEUR'].includes(edition.type) && <option value={formulaire.type}>{libelleType(formulaire.type)}</option>}<option value="VOYAGEUR">Voyageur</option><option value="CHAUFFEUR">Chauffeur</option></select></label><label className="block text-xs font-semibold text-slate-600">Mot de passe{edition && <span className="font-normal"> (laisser vide pour conserver)</span>}<input required={!edition} minLength={8} type="password" className="mt-1 h-11 w-full rounded-xl border px-3 text-sm" value={formulaire.motDePasse} onChange={(e) => setFormulaire({ ...formulaire, motDePasse: e.target.value })} /></label>{formulaire.type === 'CHAUFFEUR' && <><label className="block text-xs font-semibold text-slate-600">Téléphone<input className="mt-1 h-11 w-full rounded-xl border px-3 text-sm" value={formulaire.telephone} onChange={(e) => setFormulaire({ ...formulaire, telephone: e.target.value })} /></label><label className="block text-xs font-semibold text-slate-600">Bus affecté<select className="mt-1 h-11 w-full rounded-xl border px-3 text-sm" value={formulaire.busId} onChange={(e) => setFormulaire({ ...formulaire, busId: e.target.value })}><option value="">Aucun bus</option>{bus.map((b) => <option key={b.id} value={b.id}>{b.immatriculation}</option>)}</select></label></>}</div>{erreur && <p role="alert" className="mt-3 text-sm text-[#B3262B]">{erreur}</p>}<div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setOuvert(false)} className="h-11 rounded-full border px-5 text-sm font-bold">Annuler</button><button className="h-11 rounded-full bg-[#F5C518] px-5 text-sm font-bold">Enregistrer</button></div></form></div>}
  </>;
}
