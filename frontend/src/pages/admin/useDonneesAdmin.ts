import { useCallback, useEffect, useState } from 'react';
import { Bus, fetchNetwork, Ligne, Station } from '../../services/network';
import { Alerte, fetchOperations, Frequentation, Punctualite, Recommandation, RemplissageHoraire } from '../../services/operations';
import { BusPosition, fetchBusPositions, subscribeToBuses } from '../../services/realtime';

export function useDonneesAdmin() {
  const [lignes, setLignes] = useState<Ligne[]>([]);
  const [stations, setStations] = useState<Station[]>([]);
  const [bus, setBus] = useState<Bus[]>([]);
  const [positions, setPositions] = useState<BusPosition[]>([]);
  const [alertes, setAlertes] = useState<Alerte[]>([]);
  const [ponctualite, setPonctualite] = useState<Punctualite[]>([]);
  const [frequentation, setFrequentation] = useState<Frequentation[]>([]);
  const [remplissageHoraire, setRemplissageHoraire] = useState<RemplissageHoraire[]>([]);
  const [recommandations, setRecommandations] = useState<Recommandation[]>([]);
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState(true);

  const recharger = useCallback(async () => {
    try {
      const reseau = await fetchNetwork();
      setLignes(reseau.lines);
      setStations(reseau.stations);
      setBus(reseau.buses);
      setErreur('');
    } catch {
      setErreur('Impossible de charger le réseau : vérifiez que le serveur est lancé.');
    }
    try {
      const ops = await fetchOperations();
      setAlertes(ops.alertes);
      setPonctualite(ops.punctualite);
      setFrequentation(ops.frequentation);
      setRemplissageHoraire(ops.remplissageHoraire);
      setRecommandations(ops.recommandations);
    } catch {
      setErreur('Impossible de charger les données de gestion.');
    }
    setChargement(false);
  }, []);

  useEffect(() => {
    void recharger();
    const minuteur = window.setInterval(() => void recharger(), 60000);
    return () => window.clearInterval(minuteur);
  }, [recharger]);

  useEffect(() => {
    fetchBusPositions().then(setPositions).catch(() => undefined);
    return subscribeToBuses((p) => setPositions((courant) => [...courant.filter((i) => i.busId !== p.busId), p]));
  }, []);

  const ligneActive = lignes.find((l) => l.actif) ?? lignes[0];
  const arrets = (ligneActive?.stationIds ?? [])
    .map((id) => stations.find((s) => s.id === id))
    .filter((s): s is Station => Boolean(s));

  return { lignes, stations, bus, positions, alertes, ponctualite, frequentation, remplissageHoraire, recommandations,
    erreur, chargement, recharger, ligneActive, arrets };
}

export type DonneesAdmin = ReturnType<typeof useDonneesAdmin>;
