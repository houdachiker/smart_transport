import { useEffect, useState } from 'react';
import { AuthResponse } from '../../services/auth';
import type { BusPosition } from '../../services/realtime';
import type { Station } from '../../services/network';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import type { LatLngBoundsExpression } from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { depuis, TypeAlerte, useDonneesVoyageur } from './useDonneesVoyageur';
import './EspaceVoyageur.css';
import banner from '../../assets/banner.png';
import { createBusIcon, createStationIcon } from '../../components/MapIcons';

type Onglet = 'carte' | 'trajet' | 'notifications';

/* ---------- Utilitaires ---------- */

function etatRemplissage(taux: number | null, complet: boolean): { texte: string; classe: 'vert' | 'orange' | 'rouge' } {
  if (complet || (taux !== null && taux >= 95)) return { texte: 'Complet', classe: 'rouge' };
  if (taux !== null && taux >= 70) return { texte: 'Presque plein', classe: 'orange' };
  return { texte: 'Places disponibles', classe: 'vert' };
}
const COULEUR = { vert: '#16a05a', orange: '#f59e0b', rouge: '#e03131' } as const;

function tauxDe(p?: BusPosition): number | null {
  return p && p.capacite > 0 ? Math.round((p.nbPassagers / p.capacite) * 100) : null;
}

/* ---------- Icônes ---------- */

const trait = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

const IconCarte = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" {...trait}><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2Z" /><path d="M9 4v14M15 6v14" /></svg>
);
const IconTrajet = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" {...trait}><circle cx="6" cy="6" r="2.5" /><circle cx="18" cy="18" r="2.5" /><path d="M8.5 6H14a3 3 0 0 1 0 6h-4a3 3 0 0 0 0 6h5.5" /></svg>
);
const IconCloche = () => (
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" {...trait}><path d="M6 9a6 6 0 1 1 12 0c0 6 2 7.5 2 7.5H4S6 15 6 9Z" /><path d="M10 20a2 2 0 0 0 4 0" /></svg>
);
const IconSortie = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" {...trait}><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" /><path d="M4 12h10M10 8l4 4-4 4" /></svg>
);
const IconAlerte = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" {...trait}><path d="M12 4 2.5 20h19L12 4Z" /><path d="M12 10v4M12 17.2v.1" /></svg>
);
const IconPersonne = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" {...trait}><circle cx="12" cy="8" r="3.5" /><path d="M5 20a7 7 0 0 1 14 0" /></svg>
);
const IconPin = () => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" {...trait}><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></svg>
);
const IconHorloge = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" {...trait}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>
);
const IconNavigation = () => (
  <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" {...trait}><path d="m4 11 16-7-7 16-2.2-6.8L4 11Z" /></svg>
);
function IconeNotif({ type }: { type: TypeAlerte }) {
  return type === 'approche' ? <IconPersonne /> : <IconAlerte />;
}

/* ---------- Plan de la ligne : vraies coordonnées des stations et des bus ---------- */

interface PropsCarte {
  stations: Station[]; arretId: number; destinationId: number; positions: BusPosition[]; busChoisi?: number;
}

function CarteLigne(props: PropsCarte) {
  const bounds: LatLngBoundsExpression = props.stations.map((station) => [station.latitude, station.longitude]);
  return (
    <div className="vo-carte-zone">
      {props.stations.length < 2 ? <div className="vo-carte-vide">Aucune station sur cette ligne.</div> : (
        <MapContainer
          bounds={bounds}
          boundsOptions={{ padding: [28, 28] }}
          scrollWheelZoom
          className="vo-carte-leaflet"
        >
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <CentrerSurLigne stations={props.stations} />
          <Polyline
            positions={props.stations.map((station) => [station.latitude, station.longitude])}
            pathOptions={{ color: '#16213e', weight: 5 }}
          />
          {props.stations.map((station) => {
            const selected = station.id === props.arretId;
            const destination = station.id === props.destinationId;
            return (
              <Marker
                key={station.id}
                position={[station.latitude, station.longitude]}
                icon={createStationIcon(selected || destination)}
              >
                {(selected || destination) && <Popup>{station.nom}</Popup>}
                {!selected && !destination && <Popup>{station.nom}</Popup>}
              </Marker>
            );
          })}
          {props.positions.map((position) => (
            <Marker
              key={position.busId}
              position={[position.latitude, position.longitude]}
              icon={createBusIcon(COULEUR[etatRemplissage(tauxDe(position), position.complet).classe])}
              zIndexOffset={position.busId === props.busChoisi ? 1000 : 0}
            >
              <Popup>
                <strong>{position.immatriculation}</strong><br />
                Bus en temps réel · {position.vitesseKmh.toFixed(0)} km/h
              </Popup>
            </Marker>
          ))}
        </MapContainer>
      )}
    </div>
  );
}

function CentrerSurLigne({ stations }: { stations: Station[] }) {
  const map = useMap();
  useEffect(() => {
    if (stations.length > 1) {
      map.fitBounds(stations.map((station) => [station.latitude, station.longitude]), { padding: [28, 28] });
    }
  }, [map, stations]);
  return null;
}

/* ---------- Composant principal ---------- */

export function EspaceVoyageur({ auth, onLogout }: { auth: AuthResponse; onLogout: () => void }) {
  const d = useDonneesVoyageur(auth);
  const [onglet, setOnglet] = useState<Onglet>('carte');

  const nomStation = (id: number) => d.stationsLigne.find((s) => s.id === id)?.nom ?? '';
  const aBord = d.suiviId !== null;

  const position = d.eta ? d.positions.find((p) => p.busId === d.eta!.busId) : undefined;
  const taux = tauxDe(position);
  const etat = d.eta ? etatRemplissage(taux, d.eta.complet) : null;

  const premier = d.horaires[0];
  const dernier = d.horaires[d.horaires.length - 1];
  const depart = premier?.heure ?? (d.eta ? new Date(Date.now() + d.eta.estimatedArrivalMinutes * 60000).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '--:--');
  const arrivee = dernier?.heure ?? '--:--';
  const duree = premier && dernier ? Math.max(0, dernier.minutes - premier.minutes) : 0;
  const nbArrets = Math.max(0, d.horaires.length - 1);

  const nonLues = d.notifs.filter((n) => !n.lue).length;
  const retard = d.notifs.find((n) => n.type === 'retard' && Date.now() - n.date < 30 * 60000);

  function ouvrir(o: Onglet) {
    setOnglet(o);
    if (o === 'notifications') void d.marquerLues();
  }

  const alerteRetard = retard ? (
    <div className="vo-alerte" role="status">
      <span className="vo-alerte-icone"><IconAlerte /></span>
      <div><strong>{retard.titre}</strong><p>{retard.texte}</p></div>
    </div>
  ) : null;

  const banniere = d.erreur ? <div className="vo-banniere" role="alert">{d.erreur}</div> : null;

  const selecteurs = (
    <div className="vo-carte-bus vo-selecteurs">
      <label>
        Ligne
        <select value={d.ligneId} disabled={aBord} onChange={(e) => d.choisirLigne(Number(e.target.value))}>
          {d.lignes.map((l) => <option key={l.id} value={l.id}>{l.numero} · {l.nom}</option>)}
        </select>
      </label>
      <label>
        Montée
        <select value={d.arretId} disabled={aBord} onChange={(e) => d.choisirArret(Number(e.target.value))}>
          {d.stationsLigne.map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}
        </select>
      </label>
      <label>
        Destination
        <select value={d.destinationId} disabled={aBord} onChange={(e) => d.choisirDestination(Number(e.target.value))}>
          {d.stationsLigne.map((s) => <option key={s.id} value={s.id}>{s.nom}</option>)}
        </select>
      </label>
    </div>
  );

  return (
    <div className="vo-app">
      <header className="vo-entete">
        <span className="vo-ligne"><span className="vo-ligne-num">{d.ligne?.numero ?? '–'}</span> Ligne {d.ligne?.numero ?? ''}</span>
        <span className="vo-bonjour">Bonjour, {auth.nom}</span>
        <button className="vo-icone-btn" onClick={onLogout} aria-label="Se déconnecter"><IconSortie /></button>
      </header>

      <main className={`vo-contenu${onglet === 'carte' ? ' vo-contenu-carte' : ''}`}>
        <section className="other-user-banner vo-welcome-banner">
          <img src={banner} alt="" />
          <div className="other-user-banner-content">
            <span className="other-user-banner-kicker">VOTRE ESPACE VOYAGEUR</span>
            <h1>Bonjour, {auth.nom} !</h1>
            <p>Suivez votre ligne et vos bus en temps réel à Casablanca.</p>
          </div>
        </section>
        {onglet === 'carte' && (
          <div className="vo-carte-layout">
            <CarteLigne stations={d.stationsLigne} arretId={d.arretId} destinationId={d.destinationId} positions={d.positions} busChoisi={d.eta?.busId} />
            <section className="vo-panneau">
              {banniere}
              {d.chargement ? (
                <div className="vo-carte-bus"><p className="vo-sous">Chargement du réseau…</p></div>
              ) : d.lignes.length === 0 ? (
                <div className="vo-carte-bus"><p className="vo-sous">Aucune ligne active avec au moins deux stations. Ajoute-en une depuis l'espace administrateur.</p></div>
              ) : (
                <>
                  {selecteurs}

                  <div className="vo-carte-bus">
                    <p className="vo-arret"><IconPin /> Arrêt {nomStation(d.arretId)} · direction {nomStation(d.destinationId)}</p>

                    {!d.eta ? (
                      <p className="vo-sous">Aucun bus ne circule actuellement sur cette ligne.</p>
                    ) : aBord ? (
                      <>
                        <p className="vo-label">Trajet suivi avec le bus</p>
                        <p className="vo-gros">{d.eta.immatriculation}</p>
                        <p className="vo-sous">Arrivée estimée à {nomStation(d.destinationId)} : {arrivee}. Tu recevras les alertes de retard et de remplissage.</p>
                        <button className="vo-btn vo-btn-clair vo-pleine" onClick={() => void d.descendre()}>Je descends</button>
                      </>
                    ) : (
                      <>
                        <p className="vo-label">Prochain bus dans</p>
                        <div className="vo-attente">
                          <p className="vo-gros">{d.eta.estimatedArrivalMinutes}<span> min</span></p>
                          <div className="vo-bus-info">
                            <span>Bus {d.eta.immatriculation}</span>
                            {etat && <span className={`vo-badge vo-${etat.classe}`}>{etat.texte}</span>}
                          </div>
                        </div>

                        {taux !== null && (
                          <>
                            <div className="vo-remplissage"><span>Remplissage</span><span>{taux} %</span></div>
                            <div className="vo-barre" role="progressbar" aria-valuenow={taux} aria-valuemin={0} aria-valuemax={100}>
                              <div className={`vo-barre-rempli vo-${etat?.classe}`} style={{ width: `${Math.min(100, taux)}%` }} />
                            </div>
                          </>
                        )}
                        {position?.derniereMiseAJour && <p className="vo-fraicheur">Position du bus : {depuis(position.derniereMiseAJour).toLowerCase()}</p>}

                        <div className="vo-actions">
                          <button className="vo-btn vo-btn-clair" disabled={!d.etas[d.rang + 1]} onClick={() => d.setRang(d.rang + 1)}>J&apos;attends le suivant</button>
                          <button className="vo-btn vo-btn-jaune" onClick={() => void d.monter()}>Je monte</button>
                        </div>
                      </>
                    )}
                    {d.message && <p className="vo-message">{d.message}</p>}
                  </div>

                  {alerteRetard}

                  {d.eta && (
                    <div className="vo-carte-bus">
                      <div className="vo-titre-ligne">
                        <h2>Mon trajet</h2>
                        <button className="vo-lien" onClick={() => ouvrir('trajet')}>Détails</button>
                      </div>
                      <ul className="vo-mini-trajet">
                        <li><span className="vo-point" /><div><strong>{nomStation(d.arretId)}</strong><small>Départ</small></div><time>{depart}</time></li>
                        <li><span className="vo-point vo-point-plein" /><div><strong>{nomStation(d.destinationId)}</strong><small>Arrivée estimée</small></div><time>{arrivee}</time></li>
                      </ul>
                      {d.horaires.length > 0 && (
                        <p className="vo-resume"><IconHorloge /> {duree} min de trajet · {nbArrets} arrêt{nbArrets > 1 ? 's' : ''}</p>
                      )}
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        )}

        {onglet === 'trajet' && (
          <section className="vo-page">
            <h1>Mon trajet</h1>
            {banniere}
            {!d.eta || d.horaires.length === 0 ? (
              <div className="vo-carte-bus"><p className="vo-sous">Choisis une ligne, une montée et une destination sur l&apos;onglet Carte pour voir les horaires estimés.</p></div>
            ) : (
              <>
                <div className="vo-carte-bus vo-arrivee">
                  <span className="vo-arrivee-icone"><IconNavigation /></span>
                  <div>
                    <p className="vo-sous">{nomStation(d.arretId)} → {nomStation(d.destinationId)}</p>
                    <p className="vo-arrivee-heure">Arrivée estimée {arrivee}</p>
                  </div>
                </div>
                <div className="vo-carte-bus">
                  <p className="vo-sous vo-bus-titre">Bus {d.eta.immatriculation} · ligne {d.ligne?.numero}</p>
                  <ol className="vo-timeline">
                    {d.horaires.map((h, k) => {
                      const extremite = k === 0 || k === d.horaires.length - 1;
                      return (
                        <li key={`${h.nom}-${k}`} className={extremite ? 'vo-actuel' : 'vo-etape'}>
                          <div><strong>{h.nom}</strong><small>{h.quartier}</small></div>
                          <time>{h.heure}</time>
                        </li>
                      );
                    })}
                  </ol>
                </div>
              </>
            )}
            {alerteRetard}
          </section>
        )}

        {onglet === 'notifications' && (
          <section className="vo-page">
            <h1>Notifications</h1>
            {d.notifs.length === 0 ? (
              <div className="vo-carte-bus"><p className="vo-sous">Aucune notification pour le moment. Appuie sur « Je monte » pour recevoir les alertes d&apos;approche, de retard et de remplissage.</p></div>
            ) : (
              <ul className="vo-notifs">
                {d.notifs.map((n) => (
                  <li key={n.id} className="vo-carte-bus vo-notif">
                    <span className={`vo-notif-icone vo-type-${n.type}`}><IconeNotif type={n.type} /></span>
                    <div>
                      <div className="vo-notif-tete"><strong>{n.titre}</strong><small>{n.quand}</small></div>
                      <p>{n.texte}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </main>

      <nav className="vo-nav" aria-label="Navigation voyageur">
        <span className="vo-marque"><b>C</b> CasaBus Smart</span>
        <button className={onglet === 'carte' ? 'actif' : ''} onClick={() => ouvrir('carte')} aria-current={onglet === 'carte' ? 'page' : undefined}>
          <span className="vo-nav-icone"><IconCarte /></span>Carte
        </button>
        <button className={onglet === 'trajet' ? 'actif' : ''} onClick={() => ouvrir('trajet')} aria-current={onglet === 'trajet' ? 'page' : undefined}>
          <span className="vo-nav-icone"><IconTrajet /></span>Trajet
        </button>
        <button className={onglet === 'notifications' ? 'actif' : ''} onClick={() => ouvrir('notifications')} aria-current={onglet === 'notifications' ? 'page' : undefined}>
          <span className="vo-nav-icone"><IconCloche />{nonLues > 0 && <i className="vo-pastille" aria-label={`${nonLues} notification(s) non lue(s)`} />}</span>Notifications
        </button>
      </nav>
    </div>
  );
}

export default EspaceVoyageur;
