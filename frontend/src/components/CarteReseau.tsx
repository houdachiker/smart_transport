import { useEffect, useState } from 'react';
import { MapContainer, Marker, Popup, TileLayer } from 'react-leaflet';
import { BusPosition, fetchBusPositions, subscribeToBuses } from '../services/realtime';
import { fetchNetwork, Station } from '../services/network';
import { createBusIcon, createStationIcon } from './MapIcons';
import 'leaflet/dist/leaflet.css';
function RealtimeMap() {
  const [positions, setPositions] = useState<BusPosition[]>([]);
  const [stations, setStations] = useState<Station[]>([]);
  useEffect(() => {
    fetchBusPositions().then(setPositions).catch(() => undefined);
    fetchNetwork().then((network) => setStations(network.stations)).catch(() => undefined);
    return subscribeToBuses((position) => {
      setPositions((current) => [...current.filter((item) => item.busId !== position.busId), position]);
    });
  }, []);
  return <div className="map-container"><MapContainer center={[33.5883, -7.5898]} zoom={12} scrollWheelZoom>
    <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
    {stations.map((station) => <Marker key={`station-${station.id}`} position={[station.latitude, station.longitude]} icon={createStationIcon()}>
      <Popup><strong>{station.nom}</strong>{station.quartier && <><br />{station.quartier}</>}</Popup>
    </Marker>)}
    {positions.map((position) => <Marker key={position.busId} position={[position.latitude, position.longitude]} icon={createBusIcon(position.complet ? '#d83b48' : '#1769e0')}>
      <Popup><strong>{position.immatriculation}</strong><br />Ligne {position.ligneNumero ?? '-'}<br />{position.nbPassagers}/{position.capacite} passagers</Popup>
    </Marker>)}
  </MapContainer><div className="map-badge">{positions.length} bus connectés</div></div>;
}
export default RealtimeMap;