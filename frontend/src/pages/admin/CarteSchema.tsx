import { Station } from '../../services/network';
import { BusPosition } from '../../services/realtime';
import { couleurNiveau, NUIT, niveauRemplissage, tauxBus } from './ui';

const L = 600;
const H = 300;
const M = 50;

export function CarteSchema({ arrets, bus, hauteur = 300 }: { arrets: Station[]; bus: BusPosition[]; hauteur?: number }) {
  if (arrets.length < 2) {
    return <div className="flex items-center justify-center rounded-2xl bg-[#F1F0EB] text-sm text-slate-500" style={{ height: hauteur }}>
      Aucune station à afficher pour cette ligne
    </div>;
  }
  const lats = arrets.map((a) => a.latitude);
  const lons = arrets.map((a) => a.longitude);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLon = Math.min(...lons), maxLon = Math.max(...lons);
  const sx = (lon: number) => M + ((lon - minLon) / (maxLon - minLon || 1)) * (L - 2 * M);
  const sy = (lat: number) => H - M - ((lat - minLat) / (maxLat - minLat || 1)) * (H - 2 * M);
  const borne = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
  const trace = arrets.map((a) => `${sx(a.longitude)},${sy(a.latitude)}`).join(' ');

  return (
    <svg viewBox={`0 0 ${L} ${H}`} width="100%" height={hauteur} role="img" aria-label="Schéma de la ligne et position des bus" className="rounded-2xl bg-[#F1F0EB]">
      <path d="M0 0 H230 C170 30 90 70 0 90Z" fill="#B8DDF1" />
      <g stroke="#fff" strokeWidth="10" fill="none">
        <path d="M0 220 L600 120" /><path d="M150 0 L260 300" /><path d="M360 0 L470 300" /><path d="M0 120 L600 250" />
      </g>
      <polyline points={trace} fill="none" stroke="#D2D2CC" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points={trace} fill="none" stroke={NUIT} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      {arrets.map((a) => (
        <g key={a.id}>
          <circle cx={sx(a.longitude)} cy={sy(a.latitude)} r="9" fill="#fff" stroke={NUIT} strokeWidth="4" />
          <text x={sx(a.longitude) + 14} y={sy(a.latitude) + 22} fontSize="14" fontWeight="700" fill={NUIT}>{a.nom}</text>
        </g>
      ))}
      {bus.map((b) => {
        const x = borne(sx(b.longitude), M - 20, L - M + 20);
        const y = borne(sy(b.latitude), M - 20, H - M + 20);
        const c = couleurNiveau[niveauRemplissage(tauxBus(b.nbPassagers, b.capacite), b.complet)];
        return (
          <g key={b.busId}>
            <circle cx={x} cy={y} r="17" fill={c} opacity="0.25" />
            <circle cx={x} cy={y} r="10" fill={c} stroke="#fff" strokeWidth="3" />
            <text x={x} y={y - 20} fontSize="12" fontWeight="800" fill={NUIT} textAnchor="middle">{b.immatriculation}</text>
          </g>
        );
      })}
    </svg>
  );
}
