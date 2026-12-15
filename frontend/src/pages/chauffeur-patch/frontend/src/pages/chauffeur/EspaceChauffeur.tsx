import { CSSProperties, KeyboardEvent, PointerEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Bus as IconeBus, ChevronsRight, Flag, Gauge, LogOut, MapPin, Navigation } from 'lucide-react';
import { AuthResponse } from '../../services/auth';
import { fetchNetwork, Ligne, Station } from '../../services/network';
import {
  BusPosition, Eta, fetchEtas, fetchMonBus, subscribeToBuses, updateBusFullStatus, updateDriverPosition,
} from '../../services/realtime';
import { Niveau, niveauRemplissage, tauxBus } from '../admin/ui';

/* ------------------------------------------------------------------ */
/*  Thème « cabine » : graphite chaud + jaune CasaBus (aucun bleu).    */
/*  Tout le thème est ici : changer une valeur change toute la page.   */
/* ------------------------------------------------------------------ */
const THEME = {
  '--fond': '#131211',
  '--carte': '#1D1C1A',
  '--carte2': '#282724',
  '--bord': '#383632',
  '--texte': '#F6F4EF',
  '--doux': '#A8A49B',
  '--jaune': '#F5C518',
  '--sur-jaune': '#1A1500',
  '--vert': '#3FCF8E',
  '--vert-fond': '#15321F',
  '--orange': '#F59E0B',
  '--rouge': '#FF5A5F',
} as CSSProperties;

const carte = 'rounded-3xl border border-[color:var(--bord)] bg-[var(--carte)] p-5';
const doux = 'text-[color:var(--doux)]';

const couleurNiveau: Record<Niveau, string> = { libre: 'var(--vert)', presque: 'var(--orange)', complet: 'var(--rouge)' };
const libelleNiveau: Record<Niveau, string> = { libre: 'Places disponibles', presque: 'Presque plein', complet: 'Complet' };

/* ----------------------------- Géométrie ---------------------------- */

interface Point { latitude: number; longitude: number }

/** Projette la position du bus sur le segment [a, b] (en mètres, repère local). */
function projeter(p: Point, a: Point, b: Point) {
  const k = Math.cos((p.latitude * Math.PI) / 180);
  const versXY = (s: Point) => ({ x: (s.longitude - p.longitude) * 111320 * k, y: (s.latitude - p.latitude) * 110540 });
  const A = versXY(a);
  const B = versXY(b);
  const dx = B.x - A.x;
  const dy = B.y - A.y;
  const l2 = dx * dx + dy * dy;
  const t = l2 === 0 ? 0 : Math.max(0, Math.min(1, -(A.x * dx + A.y * dy) / l2));
  return {
    t,
    dist: Math.hypot(A.x + t * dx, A.y + t * dy),
    versA: Math.hypot(A.x, A.y),
    versB: Math.hypot(B.x, B.y),
  };
}

/** Indice du prochain arrêt : segment du parcours le plus proche du bus. */
function indiceProchainArret(bus: Point, parcours: Station[]): number {
  if (parcours.length < 2) return parcours.length - 1;
  let meilleur = { i: 0, dist: Infinity, t: 0, versA: 0, versB: 0 };
  for (let i = 0; i < parcours.length - 1; i++) {
    const r = projeter(bus, parcours[i], parcours[i + 1]);
    if (r.dist < meilleur.dist) meilleur = { i, ...r };
  }
  if (meilleur.i === 0 && meilleur.t === 0 && meilleur.versA >= 40) return 0; // pas encore au 1er arrêt
  let suivant = meilleur.i + 1;
  if (meilleur.versB < 40 && suivant < parcours.length - 1) suivant += 1; // arrêt atteint
  return suivant;
}

/* ------------------------------ Glisseur ---------------------------- */

function Glisseur({ complet, desactive, onValider }: { complet: boolean; desactive: boolean; onValider: () => void }) {
  const piste = useRef<HTMLDivElement>(null);
  const depart = useRef(0);
  const [x, setX] = useState(0);
  const [glisse, setGlisse] = useState(false);
  const POIGNEE = 56;
  const max = () => Math.max(1, (piste.current?.clientWidth ?? 0) - POIGNEE - 8);

  function appui(e: PointerEvent<HTMLButtonElement>) {
    if (desactive) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    depart.current = e.clientX - x;
    setGlisse(true);
  }
  function deplacement(e: PointerEvent<HTMLButtonElement>) {
    if (glisse) setX(Math.min(max(), Math.max(0, e.clientX - depart.current)));
  }
  function relache() {
    if (!glisse) return;
    setGlisse(false);
    if (x >= max() * 0.85) onValider();
    setX(0);
  }
  function clavier(e: KeyboardEvent<HTMLButtonElement>) {
    if (!desactive && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onValider(); }
  }

  return (
    <div className={`${carte} !p-3`}>
      <div ref={piste} className="relative h-16 overflow-hidden rounded-full bg-[var(--carte2)]">
        <div className="absolute inset-y-0 left-0 rounded-full opacity-25" style={{ width: x + POIGNEE + 8, background: complet ? 'var(--vert)' : 'var(--jaune)' }} />
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center pl-12 text-base font-bold">
          {complet ? 'Glisser pour signaler des places disponibles' : 'Glisser pour signaler bus complet'}
        </span>
        <button
          type="button"
          aria-label={complet ? 'Signaler des places disponibles' : 'Signaler bus complet'}
          disabled={desactive}
          onPointerDown={appui}
          onPointerMove={deplacement}
          onPointerUp={relache}
          onPointerCancel={relache}
          onKeyDown={clavier}
          style={{ transform: `translateX(${x}px)`, transition: glisse ? 'none' : 'transform .2s', background: complet ? 'var(--vert)' : 'var(--jaune)' }}
          className="absolute left-1 top-1 flex h-14 w-14 touch-none items-center justify-center rounded-full text-[color:var(--sur-jaune)] disabled:opacity-40"
        >
          <ChevronsRight size={26} />
        </button>
      </div>
      <p className={`mt-2 text-center text-sm ${doux}`}>
        {complet ? 'Les voyageurs voient actuellement « Complet »' : 'Les voyageurs attendront le bus suivant'}
      </p>
    </div>
  );
}

/* ------------------------------- Jauge ------------------------------ */

function Jauge({ taux, valeur, capacite, couleur }: { taux: number; valeur: number; capacite: number; couleur: string }) {
  const R = 78;
  const C = 2 * Math.PI * R;
  return (
    <div className="relative mx-auto h-[200px] w-[200px]">
      <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
        <circle cx="100" cy="100" r={R} fill="none" stroke="var(--carte2)" strokeWidth="16" />
        <circle cx="100" cy="100" r={R} fill="none" stroke={couleur} strokeWidth="16" strokeLinecap="round"
          strokeDasharray={C} strokeDashoffset={C * (1 - Math.min(100, taux) / 100)} style={{ transition: 'stroke-dashoffset .6s' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-6xl font-extrabold leading-none">{valeur}</span>
        <span className={`text-sm ${doux}`}>sur {capacite}</span>
      </div>
    </div>
  );
}

/* ------------------------------- Page ------------------------------- */

export function EspaceChauffeur({ auth, onLogout }: { auth: AuthResponse; onLogout: () => void }) {
  const [bus, setBus] = useState<BusPosition | null>(null);
  const [chargement, setChargement] = useState(true);
  const [ligne, setLigne] = useState<Ligne | null>(null);
  const [stations, setStations] = useState<Station[]>([]);
  const [partage, setPartage] = useState(false);
  const [dernierEnvoi, setDernierEnvoi] = useState<{ t: number; precision: number } | null>(null);
  const [erreur, setErreur] = useState('');
  const [maintenant, setMaintenant] = useState(Date.now());
  const [arriveeProchain, setArriveeProchain] = useState<number | null>(null);
  const [arriveeTerminus, setArriveeTerminus] = useState<number | null>(null);
  const [ecartMin, setEcartMin] = useState<number | null>(null);
  const liste = useRef<HTMLOListElement>(null);
  const ligneProchain = useRef<HTMLLIElement>(null);
  const busId = bus?.busId;

  // Horloge (1 s)
  useEffect(() => {
    const id = window.setInterval(() => setMaintenant(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  // Bus affecté au chauffeur + réseau
  useEffect(() => {
    fetchMonBus().then(setBus).catch(() => setBus(null)).finally(() => setChargement(false));
    fetchNetwork().then((r) => setStations(r.stations)).catch(() => undefined);
  }, []);
  useEffect(() => {
    if (!bus?.ligneId) return;
    fetchNetwork().then((r) => setLigne(r.lines.find((l) => l.id === bus.ligneId) ?? null)).catch(() => undefined);
  }, [bus?.ligneId]);

  // Mises à jour en direct (remplissage, vitesse…)
  useEffect(() => subscribeToBuses((p) => setBus((courant) => (courant && p.busId === courant.busId ? p : courant))), []);

  // Partage de position GPS toutes les 5 s
  useEffect(() => {
    if (!partage || busId === undefined) return;
    if (!('geolocation' in navigator)) {
      setErreur("La géolocalisation n'est pas disponible sur cet appareil.");
      setPartage(false);
      return;
    }
    const envoyer = () => navigator.geolocation.getCurrentPosition(
      async (loc) => {
        try {
          const maj = await updateDriverPosition({
            busId, latitude: loc.coords.latitude, longitude: loc.coords.longitude,
            vitesseKmh: Math.max(0, (loc.coords.speed ?? 0) * 3.6),
          });
          setBus(maj);
          setDernierEnvoi({ t: Date.now(), precision: Math.round(loc.coords.accuracy) });
          setErreur('');
        } catch {
          setErreur('Envoi impossible. Nouvel essai dans 5 s.');
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setErreur('Localisation refusée : autorisez-la dans le navigateur (HTTPS ou localhost requis).');
          setPartage(false);
        } else {
          setErreur('Position GPS indisponible pour le moment.');
        }
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 },
    );
    envoyer();
    const id = window.setInterval(envoyer, 5000);
    return () => window.clearInterval(id);
  }, [partage, busId]);

  // Parcours de la ligne, dans l'ordre, et prochain arrêt
  const parcours = useMemo(
    () => (ligne ? ligne.stationIds.map((id) => stations.find((s) => s.id === id)).filter((s): s is Station => !!s) : []),
    [ligne, stations],
  );
  const prochainIdx = bus && parcours.length ? indiceProchainArret(bus, parcours) : -1;
  const prochain = prochainIdx >= 0 ? parcours[prochainIdx] : undefined;
  const terminus = parcours.length ? parcours[parcours.length - 1] : undefined;
  const prochainId = prochain?.id;
  const terminusId = terminus?.id;

  // Heures d'arrivée et écart avec le bus qui précède (ETA du serveur, rafraîchie toutes les 15 s)
  useEffect(() => {
    if (!ligne || busId === undefined || prochainId === undefined || terminusId === undefined) return;
    let actif = true;
    const charger = async () => {
      try {
        const etasProchain: Eta[] = await fetchEtas(ligne.id, prochainId);
        const etasTerminus: Eta[] = prochainId === terminusId ? etasProchain : await fetchEtas(ligne.id, terminusId);
        if (!actif) return;
        const moi = etasProchain.find((e) => e.busId === busId);
        const moiTerminus = etasTerminus.find((e) => e.busId === busId);
        setArriveeProchain(moi ? Date.now() + moi.estimatedArrivalMinutes * 60000 : null);
        setArriveeTerminus(moiTerminus ? Date.now() + moiTerminus.estimatedArrivalMinutes * 60000 : null);
        if (moi) {
          const devant = etasProchain.filter((e) => e.busId !== busId && e.estimatedArrivalMinutes <= moi.estimatedArrivalMinutes);
          setEcartMin(devant.length ? moi.estimatedArrivalMinutes - Math.max(...devant.map((e) => e.estimatedArrivalMinutes)) : null);
        } else {
          setEcartMin(null);
        }
      } catch {
        /* on garde les dernières valeurs */
      }
    };
    void charger();
    const id = window.setInterval(() => void charger(), 15000);
    return () => { actif = false; window.clearInterval(id); };
  }, [ligne, busId, prochainId, terminusId]);

  // Garde le prochain arrêt visible dans la liste
  useEffect(() => {
    const conteneur = liste.current;
    const li = ligneProchain.current;
    if (conteneur && li) conteneur.scrollTo({ top: li.offsetTop - conteneur.clientHeight / 2, behavior: 'smooth' });
  }, [prochainIdx, parcours.length]);

  async function basculerComplet() {
    if (!bus) return;
    try {
      setBus(await updateBusFullStatus(bus.busId, !bus.complet));
      setErreur('');
    } catch {
      setErreur('Impossible de mettre à jour le statut du bus.');
    }
  }

  const heure = (ms: number) => new Date(ms).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const dansMin = (ms: number) => Math.max(0, Math.ceil((ms - maintenant) / 60000));

  const taux = bus ? tauxBus(bus.nbPassagers, bus.capacite) : 0;
  const niveau = niveauRemplissage(taux, bus?.complet ?? false);
  const secondes = dernierEnvoi ? Math.max(0, Math.round((maintenant - dernierEnvoi.t) / 1000)) : 0;

  let statutEcart: { texte: string; couleur: string } | null = null;
  if (ecartMin !== null && ligne) {
    const rapport = ecartMin / ligne.frequenceTheoriqueMin;
    statutEcart = rapport < 0.4 ? { texte: 'Trop proche', couleur: 'var(--orange)' }
      : rapport > 1.6 ? { texte: 'Écart trop grand', couleur: 'var(--orange)' }
        : { texte: 'Bon écart', couleur: 'var(--vert)' };
  }

  const enTete = (
    <header className="flex flex-wrap items-center gap-3">
      <span className="rounded-full bg-[var(--jaune)] px-5 py-2.5 text-lg font-extrabold text-[color:var(--sur-jaune)]">
        Ligne {bus?.ligneNumero ?? '–'}
      </span>
      <span className="flex items-center gap-2 rounded-full border border-[color:var(--bord)] bg-[var(--carte)] px-4 py-2.5 font-bold">
        <IconeBus size={18} />{bus?.immatriculation ?? 'Aucun bus'}
      </span>
      <span className={`hidden text-sm sm:inline ${doux}`}>{auth.nom}</span>
      <div className="ml-auto flex items-center gap-4">
        <span className="text-4xl font-extrabold tabular-nums">{new Date(maintenant).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span>
        <button onClick={onLogout} className="flex items-center gap-2 rounded-full border border-[color:var(--bord)] bg-[var(--carte)] px-4 py-2.5 text-sm font-bold hover:bg-[var(--carte2)]">
          <LogOut size={16} />Déconnexion
        </button>
      </div>
    </header>
  );

  if (chargement || !bus) {
    return (
      <div style={THEME} className="min-h-screen bg-[var(--fond)] p-4 font-sans text-[color:var(--texte)] md:p-6">
        {enTete}
        <section className={`${carte} mx-auto mt-10 max-w-lg text-center`}>
          <h1 className="text-xl font-extrabold">{chargement ? 'Chargement…' : 'Aucun bus affecté'}</h1>
          {!chargement && <p className={`mt-2 text-sm ${doux}`}>Aucun bus n’est associé à votre compte. Contactez l’administrateur du réseau.</p>}
        </section>
      </div>
    );
  }

  return (
    <div style={THEME} className="flex min-h-screen flex-col bg-[var(--fond)] p-4 font-sans text-[color:var(--texte)] md:p-6">
      {enTete}

      {erreur && <p role="alert" className="mt-4 rounded-2xl border border-[color:var(--rouge)] bg-[var(--carte)] p-3 text-sm text-[color:var(--rouge)]">{erreur}</p>}

      <div className="mt-4 grid flex-1 gap-4 lg:grid-cols-3">
        {/* Colonne 1 : partage + indicateurs */}
        <div className="flex flex-col gap-4">
          <section className={`${carte} transition-colors`} style={partage ? { background: 'var(--vert-fond)', borderColor: 'var(--vert)' } : undefined}>
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="flex items-center gap-2 text-xl font-extrabold">
                  <MapPin size={20} color={partage ? 'var(--vert)' : 'var(--doux)'} />
                  {partage ? 'Position partagée' : 'Position non partagée'}
                </h2>
                <p className={`mt-2 text-sm ${doux}`}>
                  {!partage
                    ? 'Activez le partage pour que les voyageurs vous voient sur la carte.'
                    : dernierEnvoi
                      ? `Dernier envoi il y a ${secondes < 60 ? `${secondes} s` : `${Math.floor(secondes / 60)} min`} · GPS ${dernierEnvoi.precision <= 30 ? 'précis' : 'approximatif'} (${dernierEnvoi.precision} m)`
                      : 'En attente du premier envoi…'}
                </p>
              </div>
              <button
                role="switch"
                aria-checked={partage}
                aria-label="Partager ma position"
                onClick={() => setPartage(!partage)}
                className="relative h-12 w-20 shrink-0 rounded-full transition-colors"
                style={{ background: partage ? 'var(--vert)' : 'var(--carte2)' }}
              >
                <span className="absolute top-1 h-10 w-10 rounded-full bg-white transition-all" style={{ left: partage ? 36 : 4 }} />
              </button>
            </div>
          </section>

          <div className="grid grid-cols-2 gap-4">
            <section className={carte}>
              <h3 className={`text-sm font-bold ${doux}`}>Écart avec le bus précédent</h3>
              <p className="mt-3 text-4xl font-extrabold">{ecartMin !== null ? `${ecartMin} min` : '–'}</p>
              <p className="mt-2 text-sm font-bold" style={{ color: statutEcart?.couleur ?? 'var(--doux)' }}>
                {statutEcart?.texte ?? 'Aucun bus devant vous'}
              </p>
            </section>
            <section className={carte}>
              <h3 className={`flex items-center gap-1.5 text-sm font-bold ${doux}`}><Gauge size={15} />Vitesse</h3>
              <p className="mt-3 text-4xl font-extrabold">{Math.round(bus.vitesseKmh ?? 0)}<span className="ml-1 text-lg">km/h</span></p>
              <p className={`mt-2 text-sm ${doux}`}>Dernier relevé</p>
            </section>
          </div>
        </div>

        {/* Colonne 2 : parcours */}
        <section className={carte}>
          <div className="flex items-baseline justify-between">
            <h2 className="text-xl font-extrabold">Mon parcours</h2>
            {terminus && <span className={`text-sm ${doux}`}>vers {terminus.nom}</span>}
          </div>
          {parcours.length === 0 ? (
            <p className={`mt-6 text-sm ${doux}`}>Aucun arrêt n’est défini pour cette ligne.</p>
          ) : (
            <ol ref={liste} className="relative mt-4 max-h-[420px] overflow-y-auto pr-1">
              {parcours.map((s, i) => {
                const passe = i < prochainIdx;
                const estProchain = i === prochainIdx;
                const estTerminus = i === parcours.length - 1;
                return (
                  <li key={s.id} ref={estProchain ? ligneProchain : undefined} className="relative flex gap-4 pb-6 last:pb-0">
                    {!estTerminus && <span className="absolute left-[11px] top-6 h-full w-[3px]" style={{ background: passe ? 'var(--jaune)' : 'var(--bord)' }} />}
                    <span className="relative z-10 mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full"
                      style={estProchain ? { background: 'var(--jaune)', boxShadow: '0 0 0 5px rgba(245,197,24,.25)' } : undefined}>
                      {estProchain
                        ? <span className="h-3 w-3 rounded-full bg-[var(--carte)]" />
                        : <span className="h-4 w-4 rounded-full border-[3px]" style={{ borderColor: passe ? 'var(--jaune)' : 'var(--doux)', background: passe ? 'var(--jaune)' : 'var(--carte)' }} />}
                    </span>
                    <div className="flex flex-1 items-start justify-between gap-3">
                      <div>
                        {estProchain && (
                          <p className="flex items-center gap-1 text-xs font-extrabold tracking-wide text-[color:var(--jaune)]"><Navigation size={12} />PROCHAIN ARRÊT</p>
                        )}
                        <p className={`${estProchain ? 'text-2xl' : 'text-base'} font-bold`} style={{ color: passe ? 'var(--doux)' : 'var(--texte)', opacity: passe ? 0.7 : 1 }}>{s.nom}</p>
                        {estProchain && arriveeProchain !== null && (
                          <p className="mt-0.5 text-lg font-bold text-[color:var(--jaune)]">dans {dansMin(arriveeProchain)} min</p>
                        )}
                        {estTerminus && <p className={`mt-0.5 flex items-center gap-1 text-xs ${doux}`}><Flag size={12} />Terminus</p>}
                      </div>
                      <span className={`text-base font-bold tabular-nums ${doux}`}>
                        {passe ? '—' : estProchain && arriveeProchain !== null ? heure(arriveeProchain) : estTerminus && arriveeTerminus !== null ? heure(arriveeTerminus) : ''}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
          <p className={`mt-4 text-xs ${doux}`}>Heures à venir estimées d’après votre position et la circulation.</p>
        </section>

        {/* Colonne 3 : remplissage */}
        <section className={carte}>
          <h2 className="text-xl font-extrabold">Remplissage</h2>
          <div className="mt-4">
            <Jauge taux={taux} valeur={bus.nbPassagers} capacite={bus.capacite} couleur={couleurNiveau[niveau]} />
          </div>
          <div className="mt-4 flex items-center justify-center gap-3">
            <span className="text-3xl font-extrabold">{taux} %</span>
            <span className="rounded-full px-4 py-1.5 text-sm font-extrabold text-[color:var(--sur-jaune)]" style={{ background: couleurNiveau[niveau] }}>
              {libelleNiveau[niveau]}
            </span>
          </div>
          <p className={`mt-4 text-center text-sm ${doux}`}>Les voyageurs voient ce niveau de remplissage.</p>
        </section>
      </div>

      <div className="mt-4">
        <Glisseur complet={bus.complet} desactive={false} onValider={() => void basculerComplet()} />
      </div>
    </div>
  );
}
