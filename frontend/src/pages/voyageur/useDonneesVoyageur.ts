import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { api, AuthResponse } from '../../services/auth';
import { fetchNetwork, Ligne, Station } from '../../services/network';
import { BusPosition, Eta, fetchBusPositions, fetchEtas, subscribeToBuses, subscribeToNotifications } from '../../services/realtime';

/* =====================================================================
   Données de l'espace voyageur : tout vient de TON backend
   (/api/lignes, /api/stations, /api/eta, /api/bus/positions, WebSocket,
   /api/suivis, /api/notifications). Aucune donnée n'est écrite en dur.
   ===================================================================== */

export type TypeAlerte = 'retard' | 'complet' | 'approche';

interface NotificationApi {
  id: number;
  type: string;
  message: string;
  dateEnvoi: string;
  lue: boolean;
}
interface SuiviApi {
  id: number;
  ligneId: number;
  stationMonteeId: number;
  stationDestinationId: number;
}

export interface NotifVue {
  id: number;
  type: TypeAlerte;
  titre: string;
  texte: string;
  quand: string;
  date: number;
  lue: boolean;
}
export interface Horaire {
  nom: string;
  quartier: string;
  minutes: number;
  heure: string;
}

export function depuis(iso?: string | null): string {
  if (!iso) return '';
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const min = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (min < 1) return "À l'instant";
  if (min < 60) return `Il y a ${min} min`;
  if (min < 1440) return `Il y a ${Math.round(min / 60)} h`;
  return 'Hier';
}

export function heureDans(minutes: number): string {
  return new Date(Date.now() + minutes * 60000).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

function messageErreur(e: unknown): string {
  if (axios.isAxiosError(e)) {
    if (e.response?.data?.message) return String(e.response.data.message);
    if (!e.response) return 'Le serveur ne répond pas.';
    if (e.response.status === 401 || e.response.status === 403) return 'Session expirée ou accès refusé : déconnecte-toi puis reconnecte-toi.';
  }
  return 'Une erreur est survenue.';
}

const TITRES: Record<string, string> = {
  DIX_MINUTES: 'Votre bus approche',
  CINQ_MINUTES: 'Votre bus arrive',
  RETARD: 'Retard détecté',
  BUS_COMPLET: 'Bus presque complet',
};

function versVue(n: NotificationApi): NotifVue {
  const type: TypeAlerte = n.type === 'RETARD' ? 'retard' : n.type === 'BUS_COMPLET' ? 'complet' : 'approche';
  return {
    id: n.id,
    type,
    titre: TITRES[n.type] ?? 'Information',
    texte: n.message,
    quand: depuis(n.dateEnvoi),
    date: new Date(n.dateEnvoi).getTime(),
    lue: n.lue,
  };
}

export function useDonneesVoyageur(auth: AuthResponse) {
  const [lignes, setLignes] = useState<Ligne[]>([]);
  const [stations, setStations] = useState<Station[]>([]);
  const [ligneId, setLigneId] = useState(0);
  const [arretId, setArretId] = useState(0);
  const [destinationId, setDestinationId] = useState(0);
  const [etas, setEtas] = useState<Eta[]>([]);
  const [rang, setRang] = useState(0);
  const [positions, setPositions] = useState<BusPosition[]>([]);
  const [horaires, setHoraires] = useState<Horaire[]>([]);
  const [notifs, setNotifs] = useState<NotifVue[]>([]);
  const [suiviId, setSuiviId] = useState<number | null>(null);
  const [chargement, setChargement] = useState(true);
  const [erreur, setErreur] = useState('');
  const [message, setMessage] = useState('');

  /* 1. Réseau + suivi déjà actif */
  useEffect(() => {
    let actif = true;
    Promise.all([
      fetchNetwork(),
      api.get<SuiviApi[]>('/suivis').catch(() => ({ data: [] as SuiviApi[] })),
    ])
      .then(([reseau, suivis]) => {
        if (!actif) return;
        const utiles = reseau.lines.filter((l) => l.actif && l.stationIds.length >= 2);
        setLignes(utiles);
        setStations(reseau.stations);
        const suivi = suivis.data[0];
        const ligne = utiles.find((l) => l.id === suivi?.ligneId) ?? utiles[0];
        if (!ligne) return;
        setLigneId(ligne.id);
        if (suivi && ligne.id === suivi.ligneId) {
          setArretId(suivi.stationMonteeId);
          setDestinationId(suivi.stationDestinationId);
          setSuiviId(suivi.id);
        } else {
          setArretId(ligne.stationIds[0]);
          setDestinationId(ligne.stationIds[ligne.stationIds.length - 1]);
        }
      })
      .catch((e) => actif && setErreur(messageErreur(e)))
      .finally(() => actif && setChargement(false));
    return () => { actif = false; };
  }, []);

  /* 2. Position des bus : WebSocket en direct + rechargement toutes les 5 s
        (le rechargement garde l'écran à jour même si le WebSocket est bloqué par le proxy) */
  useEffect(() => {
    const charger = () => fetchBusPositions().then(setPositions).catch(() => undefined);
    void charger();
    const minuteur = window.setInterval(charger, 5000);
    const arreter = subscribeToBuses((p) => setPositions((cur) => [...cur.filter((i) => i.busId !== p.busId), p]));
    return () => { window.clearInterval(minuteur); arreter(); };
  }, []);

  /* 3. Notifications : historique + push WebSocket */
  const chargerNotifs = useCallback(async () => {
    try {
      const { data } = await api.get<NotificationApi[]>('/notifications');
      setNotifs(data.map(versVue));
    } catch {
      /* on garde les notifications déjà affichées */
    }
  }, []);
  useEffect(() => {
    void chargerNotifs();
    const minuteur = window.setInterval(() => void chargerNotifs(), 30000);
    const arreter = subscribeToNotifications(auth.token, () => void chargerNotifs());
    return () => { window.clearInterval(minuteur); arreter(); };
  }, [auth.token, chargerNotifs]);

  /* Stations de la ligne choisie, dans l'ordre du parcours */
  const ligne = lignes.find((l) => l.id === ligneId);
  const stationsLigne = useMemo(
    () => (ligne?.stationIds ?? []).map((id) => stations.find((s) => s.id === id)).filter((s): s is Station => !!s),
    [ligne, stations],
  );

  /* 4. Prochains bus à l'arrêt (ETA calculée par le backend), toutes les 10 s */
  useEffect(() => {
    if (!ligneId || !arretId) { setEtas([]); return; }
    let actif = true;
    const charger = () => fetchEtas(ligneId, arretId)
      .then((liste) => { if (actif) { setEtas([...liste].sort((a, b) => a.estimatedArrivalMinutes - b.estimatedArrivalMinutes)); setErreur(''); } })
      .catch((e) => { if (actif) { setEtas([]); setErreur(messageErreur(e)); } });
    void charger();
    const minuteur = window.setInterval(charger, 10000);
    return () => { actif = false; window.clearInterval(minuteur); };
  }, [ligneId, arretId]);

  const eta: Eta | undefined = etas[Math.min(rang, Math.max(0, etas.length - 1))];
  const busId = eta?.busId;

  /* 5. Horaires estimés du bus choisi, de la montée jusqu'à la destination */
  useEffect(() => {
    if (!busId || !ligne || !arretId || !destinationId || arretId === destinationId) { setHoraires([]); return; }
    const ids = ligne.stationIds;
    const iMontee = ids.indexOf(arretId);
    const iDest = ids.indexOf(destinationId);
    if (iMontee < 0 || iDest < 0) { setHoraires([]); return; }
    const sequence: number[] = [];
    for (let i = iMontee; ; i = (i + 1) % ids.length) {
      sequence.push(ids[i]);
      if (i === iDest) break;
    }
    let actif = true;
    const charger = async () => {
      const lignesH = await Promise.all(sequence.map(async (sid) => {
        const liste = await fetchEtas(ligne.id, sid);
        const e = liste.find((x) => x.busId === busId);
        const st = stations.find((s) => s.id === sid);
        return e && st
          ? { nom: st.nom, quartier: st.quartier ?? '', minutes: e.estimatedArrivalMinutes, heure: heureDans(e.estimatedArrivalMinutes) }
          : null;
      }));
      if (actif) setHoraires(lignesH.filter((h): h is Horaire => h !== null));
    };
    void charger().catch(() => undefined);
    const minuteur = window.setInterval(() => void charger().catch(() => undefined), 15000);
    return () => { actif = false; window.clearInterval(minuteur); };
  }, [busId, ligne, arretId, destinationId, stations]);

  /* Actions */
  function choisirLigne(id: number) {
    const l = lignes.find((x) => x.id === id);
    if (!l) return;
    setLigneId(id);
    setArretId(l.stationIds[0]);
    setDestinationId(l.stationIds[l.stationIds.length - 1]);
    setRang(0);
    setMessage('');
  }
  function choisirArret(id: number) { setArretId(id); setRang(0); setMessage(''); }
  function choisirDestination(id: number) { setDestinationId(id); setMessage(''); }

  async function monter() {
    if (arretId === destinationId) { setMessage('Choisis une destination différente de la montée.'); return; }
    try {
      const { data } = await api.post<SuiviApi>('/suivis', { ligneId, stationMonteeId: arretId, stationDestinationId: destinationId });
      setSuiviId(data.id);
      setMessage('');
      void chargerNotifs();
    } catch (e) { setMessage(messageErreur(e)); }
  }
  async function descendre() {
    if (suiviId == null) return;
    try { await api.patch(`/suivis/${suiviId}/desactiver`); } catch { /* le suivi sera ignoré côté serveur */ }
    setSuiviId(null);
  }
  async function marquerLues() {
    const aMarquer = notifs.filter((n) => !n.lue);
    if (aMarquer.length === 0) return;
    setNotifs((cur) => cur.map((n) => ({ ...n, lue: true })));
    await Promise.allSettled(aMarquer.map((n) => api.patch(`/notifications/${n.id}/lue`)));
  }

  return {
    lignes, ligne, stationsLigne, ligneId, arretId, destinationId,
    etas, rang, setRang, eta,
    positions: positions.filter((p) => p.ligneId === ligneId && p.latitude != null && p.longitude != null),
    horaires, notifs, suiviId, chargement, erreur, message,
    choisirLigne, choisirArret, choisirDestination, monter, descendre, marquerLues,
  };
}
