import { useEffect } from 'react';
import { BusFront, Gauge, LocateFixed, Navigation } from 'lucide-react';
import { CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, Tooltip, useMap } from 'react-leaflet';
import { BusPosition, DriverPositionHistory } from '../services/realtime';
import { createBusIcon } from './MapIcons';
import sumoNetwork from '../pages/admin/sumo-network.json';
import 'leaflet/dist/leaflet.css';

function MapLocateControl({ position }: { position: [number, number] | null }) {
  const map = useMap();
  return (
    <button
      className="driver-map-locate-control"
      type="button"
      aria-label="Centrer la carte sur le bus"
      title="Centrer la carte sur le bus"
      disabled={!position}
      onClick={() => position && map.flyTo(position, Math.max(map.getZoom(), 15), { duration: 0.6 })}
    >
      <LocateFixed size={18} />
    </button>
  );
}

function FitTripBounds({
  route,
  points,
  bus,
}: {
  route: [number, number][];
  points: DriverPositionHistory[];
  bus: BusPosition | null;
}) {
  const map = useMap();
  useEffect(() => {
    const coordinates: [number, number][] = route.length > 1
      ? route
      : points.map((point) => [point.latitude, point.longitude]);
    if (bus) coordinates.push([bus.latitude, bus.longitude]);
    if (coordinates.length > 0) map.fitBounds(coordinates, { padding: [28, 28], maxZoom: 14 });
  }, [bus, map, points, route]);
  return null;
}

export default function CarteHistoriqueChauffeur({
  points,
  bus,
  ligneNumero,
}: {
  points: DriverPositionHistory[];
  bus: BusPosition | null;
  ligneNumero?: string;
}) {
  const ligne = sumoNetwork.lines.find((candidate) => candidate.numero === ligneNumero);
  const route = (ligne?.geometry ?? []) as [number, number][];
  const reliablePoints = points.filter((point) => Number.isFinite(point.latitude) && Number.isFinite(point.longitude));
  const center: [number, number] = bus ? [bus.latitude, bus.longitude] : [33.5883, -7.5898];
  const lastPoint = reliablePoints[reliablePoints.length - 1];
  const activePosition: [number, number] | null = bus
    ? [bus.latitude, bus.longitude]
    : lastPoint ? [lastPoint.latitude, lastPoint.longitude] : null;
  const speed = bus?.vitesseKmh ?? lastPoint?.vitesseKmh ?? 0;
  const direction = ligne?.nom.split(/[-–]/).slice(1).join('-').trim() || 'Parcours de la ligne';

  return (
    <div className="map-container driver-trip-map-container">
      <MapContainer center={center} zoom={12} scrollWheelZoom>
        <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <MapLocateControl position={activePosition} />
        {route.length > 1 && (
          <>
            <Polyline
              positions={route}
              pathOptions={{ color: '#fff', weight: 10, opacity: 0.9, lineCap: 'round', lineJoin: 'round' }}
              interactive={false}
            />
            <Polyline
              positions={route}
              pathOptions={{ color: '#1769d1', weight: 6, opacity: 1, lineCap: 'round', lineJoin: 'round' }}
            >
              <Popup><strong>Ligne {ligne?.numero}</strong><br />Itinéraire de référence</Popup>
            </Polyline>
          </>
        )}
        {activePosition && <CircleMarker center={activePosition} radius={22} pathOptions={{ color: '#3b82f6', weight: 1, fillColor: '#3b82f6', fillOpacity: 0.16 }} />}
        {(bus || lastPoint) && (
          <Marker
            position={activePosition ?? center}
            icon={createBusIcon('#1769e0')}
          >
            <Tooltip direction="top" offset={[0, -13]} permanent className="driver-map-position-tooltip">
              <span><Navigation size={12} />Votre position</span>
            </Tooltip>
            <Popup><strong>{bus?.immatriculation ?? lastPoint?.immatriculation}</strong><br />Ligne {bus?.ligneNumero ?? lastPoint?.ligneNumero ?? '—'}</Popup>
          </Marker>
        )}
        <FitTripBounds points={reliablePoints} bus={bus} route={route} />
      </MapContainer>
      {ligne && (
        <div className="driver-trip-map-info">
          <div className="driver-trip-map-line">
            <span className="driver-trip-map-bus-icon"><BusFront size={22} /></span>
            <span><strong>Ligne {ligne.numero}</strong><small>Direction : {direction}</small></span>
          </div>
          <span className="driver-trip-map-speed"><Gauge size={21} /><span><small>Vitesse actuelle</small><strong>{Math.round(speed)} km/h</strong></span></span>
        </div>
      )}
      {route.length < 2 && reliablePoints.length === 0 && <div className="driver-trip-map-empty">Aucune route ni position GPS disponible.</div>}
    </div>
  );
}
