import { Clock } from 'lucide-react';
import { markAlertHandled } from '../../services/operations';
import { Carte, Entete, heure, StatCard } from './ui';
import { DonneesAdmin } from './useDonneesAdmin';

export function PageRetards({ d }: { d: DonneesAdmin }) {
  const retards = d.alertes.filter((a) => a.type === 'RETARD');
  const enCours = retards.filter((a) => !a.traitee);
  async function traiter(id: number) {
    await markAlertHandled(id);
    await d.recharger();
  }
  return <>
    <Entete titre="Retards" sous="Alertes de retard remontées par le réseau" />
    <div className="grid grid-cols-3 gap-4">
      <StatCard titre="Retards signalés" valeur={String(retards.length)} Icone={Clock} teinte="orange" />
      <StatCard titre="À traiter" valeur={String(enCours.length)} Icone={Clock} teinte="rouge" />
      <StatCard titre="Dernier retard" valeur={retards[0] ? heure(retards[0].dateCreation) : '–'} sous={retards[0]?.message} Icone={Clock} teinte="nuit" />
    </div>
    <Carte className="mt-4">
      <h2 className="mb-3 font-extrabold">Détail des retards</h2>
      <table className="w-full text-left text-sm">
        <thead className="text-slate-500"><tr><th className="py-2">Heure</th><th>Bus</th><th>Ligne</th><th>Message</th><th /></tr></thead>
        <tbody>
          {retards.map((a) => {
            const bus = d.bus.find((b) => b.id === a.busId);
            return <tr key={a.id} className="border-t">
              <td className="py-3">{heure(a.dateCreation)}</td>
              <td className="font-bold">{bus?.immatriculation ?? '–'}</td>
              <td>{a.ligneNumero}</td>
              <td className="text-slate-600">{a.message}</td>
              <td className="text-right">{a.traitee
                ? <span className="text-xs font-bold text-[#1F6F4F]">Traité</span>
                : <button onClick={() => void traiter(a.id)} className="rounded-full bg-[#F5C518] px-3 py-1 text-xs font-bold">Traiter</button>}</td>
            </tr>;
          })}
        </tbody>
      </table>
      {retards.length === 0 && <p className="py-4 text-sm text-slate-500">Aucun retard signalé.</p>}
    </Carte>
  </>;
}
