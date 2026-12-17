import { useEffect, useRef } from 'react';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import type { LatLngBoundsExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { createBusIcon, createStationIcon } from '../../components/MapIcons';
import { BusPosition } from '../../services/realtime';
import { Alerte } from '../../services/operations';
import { couleurNiveau, niveauRemplissage, tauxBus } from './ui';
import sumoNetwork from './sumo-network.json';

const CENTRE_CASABLANCA: [number, number] = [33.5731, -7.5898];

function AjusterVueCarte({ bus, busSelectionneId }: { bus: BusPosition[]; busSelectionneId?: number }) {
  const map = useMap();
  const cadrageInitialEffectue = useRef(false);
  const busSelectionne = bus.find((item) => item.busId === busSelectionneId);

  useEffect(() => {
    if (cadrageInitialEffectue.current) return;
    const positions = bus.filter((position) =>
      Number.isFinite(position.latitude) && Number.isFinite(position.longitude));
    if (positions.length === 0) return;

    if (positions.length === 1) {
      map.setView([positions[0].latitude, positions[0].longitude], 14);
    } else {
      const bounds: LatLngBoundsExpression = positions.map((position): [number, number] =>
        [position.latitude, position.longitude]);
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }
    cadrageInitialEffectue.current = true;
  }, [bus, map]);

  useEffect(() => {
    if (busSelectionneId == null || !busSelectionne
      || !Number.isFinite(busSelectionne.latitude) || !Number.isFinite(busSelectionne.longitude)) return;
    map.flyTo([busSelectionne.latitude, busSelectionne.longitude], Math.max(map.getZoom(), 15), {
      animate: true,
      duration: 0.5,
    });
  }, [busSelectionne?.latitude, busSelectionne?.longitude, busSelectionneId, map]);

  return null;
}

export function CarteReseauAdmin({
  bus,
  alertes = [],
  hauteur = 520,
  busSelectionneId,
}: {
  bus: BusPosition[];
  alertes?: Alerte[];
  hauteur?: number;
  busSelectionneId?: number;
}) {
  const lignesSumo = sumoNetwork.lines;
  const stationsSumo = lignesSumo.flatMap((ligne) => ligne.stops);
  const busAvecPosition = bus.filter((position) =>
    Number.isFinite(position.latitude) && Number.isFinite(position.longitude));
  const stations = stationsSumo.filter(
    (station, index, all) => all.findIndex((candidate) => candidate.id === station.id) === index,
  );
  return (
    <div className="relative overflow-hidden rounded-2xl" style={{ height: hauteur }}>
      <MapContainer
        center={CENTRE_CASABLANCA}
        zoom={12}
        scrollWheelZoom
        className="h-full w-full"
      >
        <AjusterVueCarte bus={bus} busSelectionneId={busSelectionneId} />
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {lignesSumo.map((ligne, index) => {
          const points = ligne.geometry as [number, number][];
          if (points.length < 2) return null;
          return (
            <Polyline
              key={ligne.id}
              positions={points}
              pathOptions={{ color: ['#14213D', '#E5484D', '#2F9E6E', '#F59E0B'][index % 4], weight: 5 }}
            >
              <Popup>
                <strong>Ligne {ligne.numero}</strong>
                <br />
                {ligne.nom}
              </Popup>
            </Polyline>
          );
        })}
        {stations.map((station) => (
          <Marker
            key={station.id}
            position={[station.latitude, station.longitude]}
            icon={createStationIcon()}
          >
            <Popup>
              <strong>{station.nom}</strong>
            </Popup>
          </Marker>
        ))}
        {busAvecPosition.map((position) => {
          const taux = tauxBus(position.nbPassagers, position.capacite);
          const niveau = niveauRemplissage(taux, position.complet);
          const couleur = couleurNiveau[niveau];
          const alerteBunching = alertes.some((alerte) =>
            alerte.type === 'BUNCHING' &&
            (alerte.busId === position.busId ||
              (alerte.busId == null && alerte.ligneId === position.ligneId)),
          );
          return (
            <Marker
              key={position.busId}
              position={[position.latitude, position.longitude]}
              icon={createBusIcon(couleur)}
              zIndexOffset={alerteBunching ? 1000 : 0}
            >
              <Popup>
                <strong>{position.immatriculation}</strong>
                <br />
                Ligne {position.ligneNumero ?? '-'}
                {alerteBunching && <><br /><strong className="text-red-700">ALERTE : REGROUPEMENT</strong></>}
                <br />
                {position.nbPassagers}/{position.capacite} passagers
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
      <div className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold shadow">
        {stations.length} stations · {bus.length} bus · zoom et déplacement disponibles
      </div>
    </div>
  );
}
