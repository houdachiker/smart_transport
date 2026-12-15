import React, { FormEvent, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, BusFront, ClipboardList, Eye, EyeOff, Gauge, LayoutDashboard, LogIn, Map, MapPin, Menu, Settings, UserPlus, Users } from 'lucide-react';
import { api, AuthResponse, getAuthError, getStoredAuth, login, logout, register, Role } from './services/auth';
import { createBus, createLine, createStation, deleteBus, deleteLine, deleteStation, fetchNetwork, Bus, Ligne, Station } from './services/network';
import { BusPosition, fetchBusPositions, fetchEtas, subscribeToNotifications, updateBusFullStatus, updateDriverPosition, Eta } from './services/realtime';
import { Alerte, fetchDriverRecommendations, fetchOperations, markAlertHandled, Punctualite, Recommandation } from './services/operations';
import banner from './assets/banner.png';
import 'leaflet/dist/leaflet.css';
import './index.css';
import './App.css';
import RealtimeMap from './components/CarteReseau';
import { EspaceVoyageur } from './pages/voyageur/EspaceVoyageur';
import { EspaceAdmin } from './pages/admin/EspaceAdmin';

const roleLabels: Record<Role, string> = {
  ADMINISTRATEUR: 'Administrateur',
  GESTIONNAIRE: "Gestionnaire d'exploitation",
  CHAUFFEUR: 'Chauffeur',
  VOYAGEUR: 'Voyageur',
};

function Login({ onLogin }: { onLogin: (auth: AuthResponse) => void }) {
  const [isRegister, setIsRegister] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const auth = isRegister
        ? await register(nom, { email, motDePasse })
        : await login({ email, motDePasse });
      onLogin(auth);
    } catch (requestError) {
      setError(getAuthError(requestError));
    } finally {
      setLoading(false);
    }
  }

  return <main className="auth-page">
    <section className="auth-visual">
      <div className="auth-orb auth-orb-main" />
      <div className="auth-orb auth-orb-small" />
      <div className="auth-stars" />
      <header className="auth-brand">
        <span className="auth-brand-icon"><BusFront size={22} /></span>
        <span><strong>Smart <b>CasaBus</b></strong><small>Mobilité Casablanca</small></span>
      </header>
      <span className="auth-live">● Réseau Live · 62 lignes</span>
      <div className="auth-bus-illustration" aria-hidden="true">
        <svg viewBox="0 0 400 300" role="img" aria-label="Bus Casabus devant la skyline de Casablanca">
          <circle cx="310" cy="65" r="52" fill="#facc15" opacity=".16" />
          <circle cx="310" cy="65" r="24" fill="#facc15" />
          <path fill="#0b224b" d="M35 235V95l15-13 15 13v140H35Zm30-70h80v70H65Z" />
          <path fill="#071226" d="M0 235h400v40H0z" />
          <path fill="#facc15" d="M20 253h40v4H20zm80 0h40v4h-40zm80 0h40v4h-40zm80 0h40v4h-40zm80 0h40v4h-40z" />
          <path fill="#1d63dc" stroke="#60a5fa" strokeWidth="2" d="M95 145q0-10 12-10h198q12 0 12 12v78q0 7-9 7H102q-7 0-7-7v-80Z" />
          <path fill="#facc15" d="M95 192h222v12H95z" />
          <path fill="#081630" stroke="#38bdf8" strokeOpacity=".35" d="M106 148h46v36h-46zm54 0h46v36h-46zm54 0h46v36h-46zm56 0h38v40h-38z" />
          <path fill="#071636" d="M95 204h222v19q0 9-9 9H104q-9 0-9-9v-19Z" />
          <rect x="304" y="151" width="12" height="10" rx="2" fill="#040a1a" stroke="#facc15" />
          <text x="310" y="159" fill="#facc15" fontSize="5" fontWeight="800" textAnchor="middle">L13</text>
          <rect x="108" y="193" width="42" height="8" rx="2" fill="#060f26" />
          <text x="129" y="199" fill="#facc15" fontSize="5" fontWeight="800" textAnchor="middle">CASABUS</text>
          <rect x="311" y="210" width="7" height="10" rx="2" fill="#fef08a" />
          <circle cx="142" cy="232" r="18" fill="#0f172a" stroke="#1e3a8a" strokeWidth="3" />
          <circle cx="142" cy="232" r="7" fill="#facc15" />
          <circle cx="270" cy="232" r="18" fill="#0f172a" stroke="#1e3a8a" strokeWidth="3" />
          <circle cx="270" cy="232" r="7" fill="#facc15" />
        </svg>
      </div>
      <div className="auth-slogan">
        <span>Carte Irtiyah &amp; Pass Mensuel</span>
        <h2>Connectez-vous à<br /><b>votre trajet !</b></h2>
        <p>Suivez vos bus Casabus en temps réel et planifiez vos déplacements à travers tout le Grand Casablanca.</p>
      </div>
    </section>
    <section className="auth-panel">
      <div className="auth-form-wrap">
        <div className="auth-tabs">
          <button type="button" className={!isRegister ? 'active' : ''} onClick={() => { setIsRegister(false); setError(''); }}>Connexion</button>
          <button type="button" className={isRegister ? 'active' : ''} onClick={() => { setIsRegister(true); setError(''); }}>Inscription</button>
        </div>
        <h1>{isRegister ? 'Inscription' : 'Connexion'}</h1>
        <p className="auth-subtitle">{isRegister ? 'Créez votre compte voyageur en quelques secondes' : 'Connectez-vous avec votre adresse e-mail'}</p>
        <form className="auth-form" onSubmit={submit}>
          {isRegister && <label className="auth-field"><span>Nom complet</span><input required value={nom} onChange={(event) => setNom(event.target.value)} placeholder="Votre nom complet" /></label>}
          <label className="auth-field"><span>Adresse e-mail</span><input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="votre.nom@gmail.com" /></label>
          <label className="auth-field"><span>Mot de passe</span><div className="auth-password"><input required minLength={8} type={showPassword ? 'text' : 'password'} value={motDePasse} onChange={(event) => setMotDePasse(event.target.value)} placeholder="Votre mot de passe" /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
          {error && <div className="auth-error" role="alert">{error}</div>}
          {!isRegister && <div className="auth-options"><label><input type="checkbox" /> Se souvenir de moi</label><span>Mot de passe oublié ?</span></div>}
          <button className="auth-submit" disabled={loading}>{loading ? 'Connexion...' : isRegister ? <><UserPlus size={17} /> Créer mon compte</> : <>Se connecter <span>→</span></>}</button>
        </form>
        <p className="auth-switch">{isRegister ? 'Vous avez déjà un compte ?' : 'Pas encore de compte Smart CasaBus ?'} <button type="button" onClick={() => { setIsRegister(!isRegister); setError(''); }}>{isRegister ? 'Se connecter' : 'Créer un compte'}</button></p>
      </div>
    </section>
  </main>;
}

function Dashboard({ auth, onLogout }: { auth: AuthResponse; onLogout: () => void }) {
  const isAdmin = auth.role === 'ADMINISTRATEUR';
  const [adminOpen, setAdminOpen] = useState(false);
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><strong className="brand-mark">C</strong><span>CasaBus Smart</span></div>
      <div className="nav-label">Navigation</div>
      <a className="nav-link active" href="#dashboard"><LayoutDashboard size={18} /><span>Tableau de bord</span></a>
      <a className="nav-link" href="#map"><Map size={18} /><span>Carte temps réel</span></a>
      <a className="nav-link" href="#lines"><BusFront size={18} /><span>Lignes et bus</span></a>
      <div className="nav-label">Analyse</div>
      <a className="nav-link" href="#activity"><Activity size={18} /><span>Activité du réseau</span></a>
      <a className="nav-link" href="#users"><Users size={18} /><span>Utilisateurs</span></a>
      {isAdmin && <button className={`nav-link ${adminOpen ? 'active' : ''}`} onClick={() => setAdminOpen(true)}><Settings size={18} /><span>Administration</span></button>}
      <button className="nav-link logout-link" onClick={onLogout}><LogIn size={18} /><span>Déconnexion</span></button>
    </aside>
    <main className="main-content">
      <header className="topbar"><div><div className="eyebrow">CASABLANCA · RÉSEAU INTELLIGENT</div><h1 className="page-title">Bonjour, {auth.nom}</h1></div><div className="user-chip"><span>{roleLabels[auth.role]}</span><span className="avatar">{auth.nom[0]}</span></div></header>
      <section className="stats-grid">
        <div className="card stat-card"><div className="stat-label">Bus en circulation</div><div className="stat-value">12</div><div className="stat-meta">+2 aujourd'hui</div></div>
        <div className="card stat-card"><div className="stat-label">Lignes actives</div><div className="stat-value">4</div><div className="stat-meta">Service nominal</div></div>
        <div className="card stat-card"><div className="stat-label">Ponctualité moyenne</div><div className="stat-value">87,4%</div><div className="stat-meta">+3,2% cette semaine</div></div>
        <div className="card stat-card"><div className="stat-label">Alertes en cours</div><div className="stat-value">3</div><div className="stat-meta" style={{ color: '#c98235' }}>À traiter</div></div>
      </section>
      <section className="content-grid">
        <div className="card"><div className="card-heading"><h2>Carte du réseau en temps réel</h2><span className="eyebrow">WebSocket actif</span></div><RealtimeMap /></div>
        <div className="card"><div className="card-heading"><h2>État du service</h2><ClipboardList size={18} color="#718096" /></div><div style={{ padding: 20, color: '#627086', fontSize: 14, lineHeight: 2.2 }}><div>🟢 Ligne 01 · Service normal</div><div>🟡 Ligne 02 · Retard moyen 6 min</div><div>🟢 Ligne 03 · Service normal</div><div>🔴 Ligne 04 · Intervalle perturbé</div></div></div>
      </section>
      <EtaPanel />
      {(auth.role === 'GESTIONNAIRE' || auth.role === 'ADMINISTRATEUR') && <OperationsPanel />}
      {auth.role === 'VOYAGEUR' && <PassengerPanel auth={auth} />}
      {isAdmin && adminOpen && <AdminPanel onClose={() => setAdminOpen(false)} />}
    </main>
  </div>;
}

function EspaceChauffeur({ auth, onLogout }: { auth: AuthResponse; onLogout: () => void }) {
  const [sidebarExpanded, setSidebarExpanded] = useState(() => window.innerWidth > 900);
  return <div className={`app-shell driver-shell ${sidebarExpanded ? 'driver-sidebar-expanded' : ''}`}>
    <aside className="sidebar driver-sidebar" id="driver-navigation">
      <div className="brand"><strong className="brand-mark">C</strong><span>CasaBus Smart</span></div>
      <div className="nav-label">Espace chauffeur</div>
      <a className="nav-link active" href="#chauffeur"><BusFront size={18} /><span>Espace chauffeur</span></a>
      <a className="nav-link" href="#map"><Map size={18} /><span>Carte temps réel</span></a>
      <button className="nav-link logout-link" onClick={onLogout}><LogIn size={18} /><span>Déconnexion</span></button>
      <div className="driver-sidebar-note">CASABLANCA<br />RÉSEAU EN TEMPS RÉEL</div>
    </aside>
    <main className="main-content driver-main">
      <header className="topbar driver-topbar">
        <button className="driver-menu-button" type="button" aria-label={sidebarExpanded ? 'Réduire le menu' : 'Déployer le menu'} aria-expanded={sidebarExpanded} aria-controls="driver-navigation" onClick={() => setSidebarExpanded((expanded) => !expanded)}><Menu size={20} /></button>
        <div><div className="eyebrow">CASABLANCA · ESPACE CHAUFFEUR</div><h1 className="page-title">Tableau de bord</h1></div>
        <div className="user-chip"><span>{roleLabels[auth.role]}</span><span className="avatar">{auth.nom[0]}</span></div>
      </header>
      <div id="chauffeur">
        <section className="driver-welcome">
          <img src={banner} alt="" />
          <div className="driver-welcome-content">
            <span className="driver-welcome-kicker">VOTRE ESPACE DE CONDUITE</span>
            <h2>Bonjour, {auth.nom} !</h2>
            <p>Voici les informations de votre service en temps réel.</p>
            <span className="driver-date"><MapPin size={14} /> Casablanca · Réseau CasaBus</span>
          </div>
        </section>
        <DriverPanel auth={auth} />
      </div>
    </main>
  </div>;
}

function OperationsPanel() {
  const [punctualite, setPunctualite] = useState<Punctualite[]>([]);
  const [alertes, setAlertes] = useState<Alerte[]>([]);
  const [recommandations, setRecommandations] = useState<Recommandation[]>([]);
  useEffect(() => { fetchOperations().then((data) => { setPunctualite(data.punctualite); setAlertes(data.alertes); setRecommandations(data.recommandations); }).catch(() => undefined); }, []);
  async function handleAlert(id: number) { await markAlertHandled(id); setAlertes((items) => items.filter((item) => item.id !== id)); }
  return <section className="operations-grid"><div className="card operations-card"><div className="card-heading"><h2>Ponctualité par ligne</h2><Activity size={18} color="#718096" /></div><div className="operations-list">{punctualite.map((item) => <div className="operation-row" key={item.ligneId}><strong>Ligne {item.numero}</strong><div className="progress-track"><div className="progress-bar" style={{ width: `${item.tauxPonctualite}%` }} /></div><span>{item.tauxPonctualite.toFixed(1)}%</span></div>)}</div></div><div className="card operations-card"><div className="card-heading"><h2>Alertes actives</h2><span className="avatar">{alertes.length}</span></div><div className="operations-list">{alertes.length === 0 ? <span className="eyebrow">Aucune alerte active.</span> : alertes.map((item) => <div className="alert-row" key={item.id}><div><strong>{item.type}</strong><span>{item.message}</span></div><button className="close-button" onClick={() => void handleAlert(item.id)}>Traiter</button></div>)}</div></div><div className="card operations-card"><div className="card-heading"><h2>Recommandations</h2><ClipboardList size={18} color="#718096" /></div><div className="operations-list">{recommandations.length === 0 ? <span className="eyebrow">Les recommandations apparaîtront après l'agrégation.</span> : recommandations.slice(0, 5).map((item) => <div className="recommendation-row" key={item.id}><strong>{item.type}</strong><span>Ligne {item.ligneNumero} · {item.trancheHoraire}</span><small>{item.description}</small></div>)}</div></div></section>;
}

function PassengerPanel({ auth }: { auth: AuthResponse }) {
  const [lines, setLines] = useState<Ligne[]>([]);
  const [stations, setStations] = useState<Station[]>([]);
  const [lineId, setLineId] = useState(0);
  const [pickupId, setPickupId] = useState(0);
  const [destinationId, setDestinationId] = useState(0);
  const [message, setMessage] = useState('');
  const [notifications, setNotifications] = useState<string[]>([]);
  useEffect(() => {
    fetchNetwork().then((network) => {
      setLines(network.lines);
      setStations(network.stations);
      setLineId(network.lines[0]?.id ?? 0);
      setPickupId(network.stations[0]?.id ?? 0);
      setDestinationId(network.stations[1]?.id ?? 0);
    }).catch(() => undefined);
    return subscribeToNotifications(auth.token, (notification) => setNotifications((items) => [notification, ...items].slice(0, 5)));
  }, [auth.token]);
  async function createTracking() {
    try {
      await api.post('/suivis', { ligneId: lineId, stationMonteeId: pickupId, stationDestinationId: destinationId });
      setMessage('Suivi créé. Vous recevrez les alertes ETA et de remplissage.');
    } catch (error) {
      setMessage(getAuthError(error));
    }
  }
  return <section className="passenger-grid"><div className="tracking-panel card"><div className="card-heading"><div><h2>Mon trajet</h2><span className="eyebrow">Suivi personnalisé</span></div></div><div className="tracking-form"><select value={lineId} onChange={(event) => setLineId(Number(event.target.value))}>{lines.map((line) => <option key={line.id} value={line.id}>Ligne {line.numero} · {line.nom}</option>)}</select><select value={pickupId} onChange={(event) => setPickupId(Number(event.target.value))}>{stations.map((station) => <option key={station.id} value={station.id}>Montée : {station.nom}</option>)}</select><select value={destinationId} onChange={(event) => setDestinationId(Number(event.target.value))}>{stations.map((station) => <option key={station.id} value={station.id}>Destination : {station.nom}</option>)}</select><button className="primary-button" onClick={() => void createTracking()}>Suivre ce trajet</button>{message && <div className="demo-note">{message}</div>}</div></div><div className="notification-panel card"><div className="card-heading"><h2>Notifications</h2><span className="avatar">{notifications.length}</span></div><div className="notification-list">{notifications.length === 0 ? <span className="eyebrow">Les alertes 10 min, 5 min, retard et remplissage apparaîtront ici.</span> : notifications.map((item, index) => <div className="notification-item" key={`${item}-${index}`}>{item}</div>)}</div></div></section>;
}

function EtaPanel() {
  const [lines, setLines] = useState<Ligne[]>([]);
  const [stations, setStations] = useState<Station[]>([]);
  const [lineId, setLineId] = useState(0);
  const [stationId, setStationId] = useState(0);
  const [etas, setEtas] = useState<Eta[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchNetwork().then((network) => {
      setLines(network.lines);
      setStations(network.stations);
      setLineId(network.lines[0]?.id ?? 0);
      setStationId(network.stations[0]?.id ?? 0);
    }).catch(() => undefined);
  }, []);

  async function search() {
    if (!lineId || !stationId) return;
    setLoading(true);
    try { setEtas(await fetchEtas(lineId, stationId)); } finally { setLoading(false); }
  }

  return <section className="eta-panel card"><div className="card-heading"><div><h2>Prochains bus</h2><span className="eyebrow">ETA calculée selon trafic et position</span></div><div className="eta-filters"><select value={lineId} onChange={(event) => setLineId(Number(event.target.value))}>{lines.map((line) => <option key={line.id} value={line.id}>Ligne {line.numero}</option>)}</select><select value={stationId} onChange={(event) => setStationId(Number(event.target.value))}>{stations.map((station) => <option key={station.id} value={station.id}>{station.nom}</option>)}</select><button className="primary-button" onClick={() => void search()}>{loading ? '...' : 'Rechercher'}</button></div></div><div className="eta-list">{etas.length === 0 ? <span className="eyebrow">Sélectionnez une ligne et une station pour consulter les prochains passages.</span> : etas.map((eta) => <div className="eta-row" key={eta.busId}><strong>{eta.estimatedArrivalMinutes} min</strong><span>{eta.immatriculation}</span><span className={eta.complet ? 'eta-full' : 'eta-available'}>{eta.complet ? 'Complet' : 'Places disponibles'}</span><small>Confiance {Math.round(eta.confidence * 100)}%</small></div>)}</div></section>;
}

function DriverPanel({ auth }: { auth: AuthResponse }) {
  const [positions, setPositions] = useState<BusPosition[]>([]);
  const [recommandations, setRecommandations] = useState<Recommandation[]>([]);
  const [notifications, setNotifications] = useState<string[]>([]);
  const [sharing, setSharing] = useState(false);
  const [full, setFull] = useState(false);
  const bus = positions[0];
  useEffect(() => {
    fetchBusPositions().then(setPositions).catch(() => undefined);
    fetchDriverRecommendations().then(setRecommandations).catch(() => undefined);
    return subscribeToNotifications(auth.token, (notification) => setNotifications((items) => [notification, ...items].slice(0, 5)));
  }, [auth.token]);
  useEffect(() => {
    if (!sharing || !bus) return;
    const send = () => navigator.geolocation.getCurrentPosition(
      (location) => void updateDriverPosition({ busId: bus.busId, latitude: location.coords.latitude, longitude: location.coords.longitude, vitesseKmh: Math.max(0, (location.coords.speed ?? 0) * 3.6) }),
      () => undefined,
    );
    send();
    const interval = window.setInterval(send, 5000);
    return () => window.clearInterval(interval);
  }, [sharing, bus]);
  const occupancy = bus && bus.capacite > 0 ? Math.round((bus.nbPassagers / bus.capacite) * 100) : 0;
  return <>
    <section className="driver-stats-grid" aria-label="Indicateurs de service">
      <article className="card driver-stat-card"><span className="driver-stat-icon"><BusFront size={20} /></span><div><span className="stat-label">Bus affecté</span><strong>{bus?.immatriculation ?? '—'}</strong><small>{bus ? `Ligne ${bus.ligneNumero ?? '—'}` : 'Aucun bus en service'}</small></div></article>
      <article className="card driver-stat-card"><span className="driver-stat-icon green"><Activity size={20} /></span><div><span className="stat-label">Remplissage</span><strong>{bus ? `${occupancy}%` : '—'}</strong><small>{bus ? `${bus.nbPassagers} / ${bus.capacite} voyageurs` : 'Données indisponibles'}</small></div></article>
      <article className="card driver-stat-card"><span className="driver-stat-icon purple"><Gauge size={20} /></span><div><span className="stat-label">Vitesse actuelle</span><strong>{bus ? `${Math.round(bus.vitesseKmh)} km/h` : '—'}</strong><small>{bus ? 'Dernier relevé du véhicule' : 'Données indisponibles'}</small></div></article>
      <article className="card driver-stat-card"><span className="driver-stat-icon orange"><MapPin size={20} /></span><div><span className="stat-label">Position GPS</span><strong>{sharing ? 'Partagée' : 'En pause'}</strong><small>{sharing ? 'Visible sur la carte' : 'Partage désactivé'}</small></div></article>
    </section>
    <section className="driver-dashboard-grid">
      <div className="card driver-map-card" id="map">
        <div className="card-heading"><div><h2>Carte en temps réel</h2><span className="eyebrow">Suivez les bus du réseau</span></div><span className="driver-live-badge"><i /> En direct</span></div>
        <RealtimeMap />
      </div>
      <div className="driver-side-column">
        <section className="card driver-service-card">
          <div className="card-heading"><div><h2>Mon service</h2><span className="eyebrow">{bus ? `${bus.immatriculation} · Ligne ${bus.ligneNumero ?? '—'}` : 'Affectation du véhicule'}</span></div><BusFront size={19} color="#1769e0" /></div>
          <div className="driver-service-actions">
            <p>{sharing ? 'Votre position est partagée avec les voyageurs.' : 'Activez le partage pour apparaître sur la carte.'}</p>
            <button className="driver-primary-action" onClick={() => setSharing(!sharing)} disabled={!bus}>{sharing ? 'Arrêter le partage GPS' : 'Partager ma position'}</button>
            <button className={`full-button ${full ? 'selected' : ''}`} onClick={() => { if (bus) { setFull(!full); void updateBusFullStatus(bus.busId, !full); } }} disabled={!bus}>{full ? 'Bus complet' : 'Places disponibles'}</button>
          </div>
        </section>
        <section className="card driver-recommendations">
          <div className="card-heading"><div><h2>Informations utiles</h2><span className="eyebrow">Alertes et consignes</span></div><span className="avatar">{recommandations.length + notifications.length}</span></div>
          <div className="notification-list">
            {notifications.map((notification, index) => <div className="notification-item driver-notification" key={`${notification}-${index}`}>{notification}</div>)}
            {recommandations.length === 0 && notifications.length === 0
              ? <span className="eyebrow">Aucune information pour le moment.</span>
              : recommandations.map((recommendation) => <div className="recommendation-row" key={recommendation.id}><strong>{recommendation.type}</strong><span>{recommendation.trancheHoraire} · {recommendation.immatriculation ?? 'Votre bus'}</span><small>{recommendation.description}</small></div>)}
          </div>
        </section>
      </div>
    </section>
  </>;
}

function AdminPanel({ onClose }: { onClose: () => void }) {
  const [lines, setLines] = useState<Ligne[]>([]);
  const [stations, setStations] = useState<Station[]>([]);
  const [buses, setBuses] = useState<Bus[]>([]);
  const [lineForm, setLineForm] = useState({ numero: '', nom: '', actif: true, frequenceTheoriqueMin: 15 });
  const [stationForm, setStationForm] = useState({ nom: '', latitude: 33.5883, longitude: -7.5898, quartier: '' });
  const [busForm, setBusForm] = useState({ immatriculation: '', capacite: 80, nbPassagers: 0, complet: false, ligneId: 0 });
  const [error, setError] = useState('');
  const [loaded, setLoaded] = useState(false);

  async function load() {
    try {
      const network = await fetchNetwork();
      setLines(network.lines);
      setStations(network.stations);
      setBuses(network.buses);
      setBusForm((current) => ({ ...current, ligneId: current.ligneId || network.lines[0]?.id || 0 }));
      setLoaded(true);
    } catch (requestError) {
      setError(getAuthError(requestError));
    }
  }

  useEffect(() => {
    void load();
  }, []);

  if (!loaded) {
    return <div className="admin-panel card"><div className="card-heading"><h2>Administration du réseau</h2><button className="close-button" onClick={onClose}>Fermer</button></div><div className="admin-body">Chargement des données...</div></div>;
  }

  async function submitLine(event: FormEvent) {
    event.preventDefault();
    try { const line = await createLine(lineForm); setLines([...lines, line]); setLineForm({ numero: '', nom: '', actif: true, frequenceTheoriqueMin: 15 }); } catch (requestError) { setError(getAuthError(requestError)); }
  }

  async function submitStation(event: FormEvent) {
    event.preventDefault();
    try { const station = await createStation(stationForm); setStations([...stations, station]); setStationForm({ nom: '', latitude: 33.5883, longitude: -7.5898, quartier: '' }); } catch (requestError) { setError(getAuthError(requestError)); }
  }

  async function submitBus(event: FormEvent) {
    event.preventDefault();
    try { const bus = await createBus(busForm); setBuses([...buses, bus]); setBusForm({ ...busForm, immatriculation: '', nbPassagers: 0 }); } catch (requestError) { setError(getAuthError(requestError)); }
  }

  async function removeLine(line: Ligne) {
    if (!window.confirm(`Supprimer la ligne ${line.numero} ?`)) return;
    try { await deleteLine(line.id); setLines(lines.filter((item) => item.id !== line.id)); } catch (requestError) { setError(getAuthError(requestError)); }
  }

  async function removeStation(station: Station) {
    if (!window.confirm(`Supprimer la station ${station.nom} ?`)) return;
    try { await deleteStation(station.id); setStations(stations.filter((item) => item.id !== station.id)); } catch (requestError) { setError(getAuthError(requestError)); }
  }

  async function removeBus(bus: Bus) {
    if (!window.confirm(`Supprimer le bus ${bus.immatriculation} ?`)) return;
    try { await deleteBus(bus.id); setBuses(buses.filter((item) => item.id !== bus.id)); } catch (requestError) { setError(getAuthError(requestError)); }
  }

  return <section className="admin-panel card">
    <div className="card-heading"><div><h2>Administration du réseau</h2><span className="eyebrow">Création de lignes, stations et bus</span></div><button className="close-button" onClick={onClose}>Fermer</button></div>
    {error && <div className="form-error admin-error">{error}</div>}
    <div className="admin-grid">
      <form className="admin-form" onSubmit={submitLine}><h3>Nouvelle ligne</h3><input required placeholder="Numéro (ex. 05)" value={lineForm.numero} onChange={(event) => setLineForm({ ...lineForm, numero: event.target.value })} /><input required placeholder="Nom de la ligne" value={lineForm.nom} onChange={(event) => setLineForm({ ...lineForm, nom: event.target.value })} /><input required type="number" min="1" placeholder="Fréquence (min)" value={lineForm.frequenceTheoriqueMin} onChange={(event) => setLineForm({ ...lineForm, frequenceTheoriqueMin: Number(event.target.value) })} /><button className="primary-button">Ajouter la ligne</button></form>
      <form className="admin-form" onSubmit={submitStation}><h3>Nouvelle station</h3><input required placeholder="Nom" value={stationForm.nom} onChange={(event) => setStationForm({ ...stationForm, nom: event.target.value })} /><input required type="number" step="any" placeholder="Latitude" value={stationForm.latitude} onChange={(event) => setStationForm({ ...stationForm, latitude: Number(event.target.value) })} /><input required type="number" step="any" placeholder="Longitude" value={stationForm.longitude} onChange={(event) => setStationForm({ ...stationForm, longitude: Number(event.target.value) })} /><input placeholder="Quartier" value={stationForm.quartier} onChange={(event) => setStationForm({ ...stationForm, quartier: event.target.value })} /><button className="primary-button">Ajouter la station</button></form>
      <form className="admin-form" onSubmit={submitBus}><h3>Nouveau bus</h3><input required placeholder="Immatriculation" value={busForm.immatriculation} onChange={(event) => setBusForm({ ...busForm, immatriculation: event.target.value })} /><input required type="number" min="1" placeholder="Capacité" value={busForm.capacite} onChange={(event) => setBusForm({ ...busForm, capacite: Number(event.target.value) })} /><select required value={busForm.ligneId} onChange={(event) => setBusForm({ ...busForm, ligneId: Number(event.target.value) })}>{lines.map((line) => <option key={line.id} value={line.id}>Ligne {line.numero}</option>)}</select><button className="primary-button">Ajouter le bus</button></form>
    </div>
    <div className="admin-lists"><div><h3>Lignes ({lines.length})</h3>{lines.map((line) => <div className="admin-row" key={line.id}><strong>{line.numero}</strong><span>{line.nom}</span><small>{line.frequenceTheoriqueMin} min</small><button className="row-delete" onClick={() => removeLine(line)}>Supprimer</button></div>)}</div><div><h3>Stations ({stations.length})</h3>{stations.slice(0, 6).map((station) => <div className="admin-row" key={station.id}><strong>{station.nom}</strong><small>{station.latitude.toFixed(4)}, {station.longitude.toFixed(4)}</small><button className="row-delete" onClick={() => removeStation(station)}>Supprimer</button></div>)}</div><div><h3>Bus ({buses.length})</h3>{buses.map((bus) => <div className="admin-row" key={bus.id}><strong>{bus.immatriculation}</strong><span>Ligne {bus.ligneNumero ?? '-'}</span><small>{bus.nbPassagers}/{bus.capacite}</small><button className="row-delete" onClick={() => removeBus(bus)}>Supprimer</button></div>)}</div></div>
  </section>;
}

function App() {
  const [auth, setAuth] = useState<AuthResponse | null>(getStoredAuth);
  function signOut() {
    logout();
    setAuth(null);
  }
  if (!auth) return <Login onLogin={setAuth} />;
  if (auth.role === 'VOYAGEUR') return <EspaceVoyageur auth={auth} onLogout={signOut} />;
  if (auth.role === 'CHAUFFEUR') return <EspaceChauffeur auth={auth} onLogout={signOut} />;
  if (auth.role === 'ADMINISTRATEUR' || auth.role === 'GESTIONNAIRE') {
    return <EspaceAdmin auth={auth} onLogout={signOut} />;
  }
  return <Dashboard auth={auth} onLogout={signOut} />;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);