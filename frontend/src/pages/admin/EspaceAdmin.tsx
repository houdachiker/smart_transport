import { useState } from 'react';
import { BarChart3, Clock, Layers, LayoutDashboard, LogOut, Map as IconeCarte, SlidersHorizontal, Bus as IconeBus, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { AuthResponse } from '../../services/auth';
import { PageCarteTempsReel } from './PageCarteTempsReel';
import { PageGererReseau } from './PageGererReseau';
import { PageGererUtilisateurs } from './PageGererUtilisateurs';
import { PageRegroupements } from './PageRegroupements';
import { PageRetards } from './PageRetards';
import { PageStatistiques } from './PageStatistiques';
import { PageTableauDeBord } from './PageTableauDeBord';
import { useDonneesAdmin } from './useDonneesAdmin';
import banner from '../../assets/banner.png';

type Page = 'tableau' | 'carte' | 'retards' | 'regroupements' | 'statistiques' | 'reseau' | 'utilisateurs';

const menu: { id: Page; nom: string; Icone: LucideIcon }[] = [
  { id: 'tableau', nom: 'Tableau de bord', Icone: LayoutDashboard },
  { id: 'carte', nom: 'Carte temps réel', Icone: IconeCarte },
  { id: 'retards', nom: 'Retards', Icone: Clock },
  { id: 'regroupements', nom: 'Regroupements', Icone: Layers },
  { id: 'statistiques', nom: 'Statistiques', Icone: BarChart3 },
  { id: 'reseau', nom: 'Gérer le réseau', Icone: SlidersHorizontal },
  { id: 'utilisateurs', nom: 'Utilisateurs', Icone: Users },
];

export function EspaceAdmin({ auth, onLogout }: { auth: AuthResponse; onLogout: () => void }) {
  const [page, setPage] = useState<Page>('tableau');
  const d = useDonneesAdmin();
  const allerA = (cible: string) => setPage(cible as Page);
  const initiales = auth.nom.split(' ').map((m) => m[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="flex min-h-screen bg-[#F6F7FB] font-sans text-[#14213D]">
      <aside className="sticky top-0 flex h-screen w-[230px] shrink-0 flex-col bg-[#14213D] p-4 text-slate-300">
        <div className="mb-6 flex items-center gap-2 px-2 text-lg font-extrabold text-white">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F5C518] text-[#14213D]"><IconeBus size={18} /></span>
          CasaBus <span className="text-[#F5C518]">Smart</span>
        </div>
        <nav className="space-y-1">
          {menu.map(({ id, nom, Icone }) => (
            <button key={id} onClick={() => setPage(id)} className={`flex w-full items-center gap-3 rounded-full px-4 py-2.5 text-left text-sm ${page === id ? 'bg-[#F5C518] font-bold text-[#14213D]' : 'hover:bg-white/10'}`}>
              <Icone size={17} />{nom}
            </button>
          ))}
        </nav>
        <div className="mt-auto border-t border-white/10 pt-4">
          <div className="mb-3 flex items-center gap-3 px-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-xs font-bold text-white">{initiales}</span>
            <div className="text-sm"><div className="font-bold text-white">{auth.nom}</div><div className="text-xs">{auth.role === 'ADMINISTRATEUR' ? 'Administrateur' : 'Gestionnaire'}</div></div>
          </div>
          <button onClick={onLogout} className="flex items-center gap-3 px-3 py-2 text-sm hover:text-white"><LogOut size={16} />Déconnexion</button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-8">
        <section className="other-user-banner">
          <img src={banner} alt="" />
          <div className="other-user-banner-content">
            <span className="other-user-banner-kicker">CENTRE DE PILOTAGE CASABUS</span>
            <h1>Bonjour, {auth.nom} !</h1>
            <p>Retrouvez en un coup d’œil l’activité du réseau et ses outils de gestion.</p>
          </div>
        </section>
        {d.erreur && <p role="alert" className="mb-4 rounded-2xl bg-[#FDE2E3] p-3 text-sm text-[#B3262B]">{d.erreur}</p>}
        {page === 'tableau' && <PageTableauDeBord d={d} allerA={allerA} />}
        {page === 'carte' && <PageCarteTempsReel d={d} />}
        {page === 'retards' && <PageRetards d={d} />}
        {page === 'regroupements' && <PageRegroupements d={d} allerA={allerA} />}
        {page === 'statistiques' && <PageStatistiques d={d} allerA={allerA} />}
        {page === 'reseau' && <PageGererReseau d={d} />}
        {page === 'utilisateurs' && <PageGererUtilisateurs bus={d.bus} />}
      </main>
    </div>
  );
}
