import { MapContainer, Marker, Polyline, Popup, TileLayer } from 'react-leaflet';
import type { LatLngBoundsExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { createBusIcon, createStationIcon } from '../../components/MapIcons';
import { BusPosition } from '../../services/realtime';
import { Alerte } from '../../services/operations';
import { couleurNiveau, niveauRemplissage, tauxBus } from './ui';
import sumoNetwork from './sumo-network.json';

const CENTRE_CASABLANCA: [number, number] = [33.5731, -7.5898];

export function CarteReseauAdmin({
  bus,
  alertes = [],
  hauteur = 520,
}: {
  bus: BusPosition[];
  alertes?: Alerte[];
  hauteur?: number;
}) {
  const lignesSumo = sumoNetwork.lines;
  const stationsSumo = lignesSumo.flatMap((ligne) => ligne.stops);
  const stations = stationsSumo.filter(
    (station, index, all) => all.findIndex((candidate) => candidate.id === station.id) === index,
  );
  const toutesLesCoordonnees: [number, number][] = stations.map((station) => [
    station.latitude,
    station.longitude,
  ]);
  const bounds: LatLngBoundsExpression | undefined =
    toutesLesCoordonnees.length > 1 ? toutesLesCoordonnees : undefined;

  return (
    <div className="relative overflow-hidden rounded-2xl" style={{ height: hauteur }}>
      <MapContainer
        center={CENTRE_CASABLANCA}
        zoom={11}
        bounds={bounds}
        boundsOptions={{ padding: [28, 28] }}
        scrollWheelZoom
        className="h-full w-full"
      >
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
        {bus.map((position) => {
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
              icon={createBusIcon(alerteBunching ? '#ef4444' : couleur)}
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
