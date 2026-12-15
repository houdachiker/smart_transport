import { divIcon } from 'leaflet';

const busSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 18V5.8A2.8 2.8 0 0 1 7.8 3h8.4A2.8 2.8 0 0 1 19 5.8V18M5 10h14M5 14h14M8 18v2m8-2v2M8 6v2m8-2v2" /><circle cx="8" cy="17" r="1" /><circle cx="16" cy="17" r="1" /></svg>`;
const stationSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></svg>`;

function markerIcon(svg: string, color: string, kind: string) {
  return divIcon({
    className: `transport-map-marker transport-map-marker-${kind}`,
    html: `<span style="--marker-color:${color}">${svg}</span>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -17],
  });
}

export function createBusIcon(color = '#1769e0') {
  return markerIcon(busSvg, color, 'bus');
}

export function createStationIcon(selected = false) {
  return markerIcon(stationSvg, selected ? '#f5a623' : '#1769e0', selected ? 'station-selected' : 'station');
}
