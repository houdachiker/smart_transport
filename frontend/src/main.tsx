import React, { FormEvent, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, Bell, BusFront, CalendarDays, CheckCircle2, CircleAlert, ClipboardList, Clock3, Eye, EyeOff, Gauge, Home, Info, LayoutDashboard, LogOut, Map, MapPin, Menu, Route, Send, Settings, UserPlus, Users, Wrench } from 'lucide-react';
import { api, AuthResponse, getAuthError, getStoredAuth, login, logout, register, Role } from './services/auth';
import { createBus, createLine, createStation, deleteBus, deleteLine, deleteStation, fetchNetwork, Bus, Ligne, Station } from './services/network';
import { BusPosition, DriverPositionHistory, fetchDriverBusPosition, fetchDriverPositionHistory, fetchEtas, subscribeToBuses, subscribeToNotifications, updateBusFullStatus, updateDriverPosition, Eta } from './services/realtime';
import { Alerte, fetchDriverRecommendations, fetchOperations, markAlertHandled, Punctualite, Recommandation } from './services/operations';
import banner from './assets/banner.png';
import 'leaflet/dist/leaflet.css';
import './index.css';
import './App.css';
import RealtimeMap from './components/CarteReseau';
import CarteHistoriqueChauffeur from './components/CarteHistoriqueChauffeur';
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
      <button className="nav-link logout-link" onClick={onLogout}><LogOut size={18} /><span>Déconnexion</span></button>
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

type DriverTripPeriod = 'today' | 'week' | 'month' | 'custom';
interface DriverTrip {
  id: string;
  points: DriverPositionHistory[];
  start: Date;
  end: Date;
  durationMinutes: number;
  distanceKm: number;
}

function getLocalDateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getTripStartTime(period: DriverTripPeriod, customDate: string) {
  const start = period === 'custom' ? new Date(`${customDate}T00:00:00`) : new Date();
  start.setHours(0, 0, 0, 0);
  if (period === 'week') start.setDate(start.getDate() - 6);
  if (period === 'month') start.setDate(1);
  return start.toISOString();
}

function getDistanceKm(first: DriverPositionHistory, second: DriverPositionHistory) {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const latitudeDelta = radians(second.latitude - first.latitude);
  const longitudeDelta = radians(second.longitude - first.longitude);
  const a = Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(radians(first.latitude)) * Math.cos(radians(second.latitude))
    * Math.sin(longitudeDelta / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getDriverTrips(points: DriverPositionHistory[]): DriverTrip[] {
  const groups: DriverPositionHistory[][] = [];
  points.forEach((point) => {
    const currentGroup = groups[groups.length - 1];
    const previous = currentGroup?.[currentGroup.length - 1];
    if (!previous || new Date(point.horodatage).getTime() - new Date(previous.horodatage).getTime() > 30 * 60 * 1000) {
      groups.push([point]);
    } else {
      currentGroup.push(point);
    }
  });
  return groups.map((group) => {
    const start = new Date(group[0].horodatage);
    const end = new Date(group[group.length - 1].horodatage);
    const drivingSeconds = group.slice(1).reduce((total, point, index) => {
      const previous = group[index];
      const elapsedSeconds = (new Date(point.horodatage).getTime() - new Date(previous.horodatage).getTime()) / 1000;
      return total + (point.vitesseKmh > 1 && elapsedSeconds <= 120 ? elapsedSeconds : 0);
    }, 0);
    const distanceKm = group.slice(1).reduce((total, point, index) => {
      const previous = group[index];
      const distance = getDistanceKm(previous, point);
      return total + (distance <= 0.5 ? distance : 0);
    }, 0);
    return {
      id: `${group[0].busId}-${group[0].horodatage}`,
      points: group,
      start,
      end,
      durationMinutes: Math.round(drivingSeconds / 60),
      distanceKm,
    };
  }).reverse();
}

function formatDuration(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return hours > 0 ? `${hours} h ${String(remainingMinutes).padStart(2, '0')} min` : `${remainingMinutes} min`;
}

function EspaceChauffeur({ auth, onLogout }: { auth: AuthResponse; onLogout: () => void }) {
  const [sidebarExpanded, setSidebarExpanded] = useState(() => window.innerWidth > 900);
  const [activeSection, setActiveSection] = useState('chauffeur');
  useEffect(() => {
    function closeSidebarOnEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') setSidebarExpanded(false);
    }
    window.addEventListener('keydown', closeSidebarOnEscape);
    return () => window.removeEventListener('keydown', closeSidebarOnEscape);
  }, []);
  useEffect(() => {
    window.history.replaceState(null, '', `#${activeSection}`);
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(activeSection)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [activeSection]);
  function navigateToSection(event: React.MouseEvent<HTMLAnchorElement>, section: string) {
    event.preventDefault();
    setActiveSection(section);
    if (window.innerWidth <= 800) setSidebarExpanded(false);
  }
  return <div className={`app-shell driver-shell ${sidebarExpanded ? 'driver-sidebar-expanded' : ''} ${activeSection === 'mes-trajets' ? 'driver-trips-view' : ''}`}>
    {sidebarExpanded && window.innerWidth <= 800 && <button className="driver-sidebar-backdrop" type="button" aria-label="Fermer le menu" onClick={() => setSidebarExpanded(false)} />}
    <aside className="sidebar driver-sidebar" id="driver-navigation">
      <a className="driver-brand" href="#chauffeur" aria-label="SmartBus, accueil" onClick={(event) => navigateToSection(event, 'chauffeur')}>
        <span className="driver-brand-icon"><BusFront size={27} /></span>
        <strong>SmartBus</strong>
      </a>
      <nav className="driver-navigation" aria-label="Navigation chauffeur">
        <a className={`driver-nav-link ${activeSection === 'chauffeur' ? 'active' : ''}`} href="#chauffeur" onClick={(event) => navigateToSection(event, 'chauffeur')}><Home size={17} /><span>Accueil</span></a>
        <a className={`driver-nav-link ${activeSection === 'mes-trajets' ? 'active' : ''}`} href="#mes-trajets" onClick={(event) => navigateToSection(event, 'mes-trajets')}><Map size={17} /><span>Mes trajets</span></a>
      </nav>
      <button className="driver-logout" onClick={onLogout}><LogOut size={16} /><span>Déconnexion</span></button>
      <div className="driver-sidebar-skyline" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
    </aside>
    <main className="main-content driver-main">
      <div id="chauffeur">
        <section className="driver-welcome" aria-label="Accueil chauffeur">
          <img src={banner} alt="" />
          <button className="driver-menu-button" type="button" aria-label={sidebarExpanded ? 'Réduire le menu' : 'Déployer le menu'}
            aria-expanded={sidebarExpanded} aria-controls="driver-navigation"
            onClick={() => setSidebarExpanded((expanded) => !expanded)}><Menu size={20} /></button>
          <div className="driver-avatar" aria-hidden="true">
            <svg viewBox="0 0 96 96">
              <circle cx="48" cy="48" r="48" fill="#d9eaff" />
              <path d="M17 88c2-17 13-27 31-27s29 10 31 27" fill="#1769b7" />
              <path d="M33 59l15 16 15-16-6-8H39z" fill="#fff" />
              <path d="M31 40c0-17 7-25 17-25s17 8 17 25v8c0 12-8 20-17 20s-17-8-17-20z" fill="#e7a77e" />
              <path d="M28 39c0-19 8-29 21-29 11 0 19 8 19 24-5-2-9-6-11-11-6 7-16 10-29 10z" fill="#14213d" />
              <path d="M27 29c4-13 12-19 23-19s19 6 22 19H27z" fill="#163c72" />
              <path d="M26 27h48v6H26z" fill="#f5c518" />
              <circle cx="42" cy="42" r="2" fill="#14213d" /><circle cx="55" cy="42" r="2" fill="#14213d" />
              <path d="M43 52c3 3 7 3 10 0" fill="none" stroke="#9e553d" strokeWidth="2" strokeLinecap="round" />
              <path d="M37 78l11-8 11 8-5 10H42z" fill="#f5c518" />
            </svg>
            <span />
          </div>
          <div className="driver-welcome-content">
            <h1>Bonjour, {auth.nom} ! 👋</h1>
            <p>{activeSection === 'mes-trajets' ? 'Voici un aperçu de vos trajets récents' : 'Voici un aperçu de votre activité aujourd’hui'}</p>
          </div>
          <span className="driver-date-chip"><CalendarDays size={15} />{new Date().toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}<span className="driver-date-chevron">⌄</span></span>
        </section>
        <DriverPanel auth={auth} activeSection={activeSection} onNavigate={setActiveSection} />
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

function DriverPanel({ auth, activeSection, onNavigate }: { auth: AuthResponse; activeSection: string; onNavigate: (section: string) => void }) {
  const [bus, setBus] = useState<BusPosition | null>(null);
  const [recommandations, setRecommandations] = useState<Recommandation[]>([]);
  const [notifications, setNotifications] = useState<string[]>([]);
  const [sharing, setSharing] = useState(false);
  const [serviceError, setServiceError] = useState('');
  const [historyPeriod, setHistoryPeriod] = useState<DriverTripPeriod>('today');
  const [customDate, setCustomDate] = useState(() => getLocalDateInputValue(new Date()));
  const [history, setHistory] = useState<DriverPositionHistory[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [selectedTripId, setSelectedTripId] = useState<string | null>(null);
  useEffect(() => {
    fetchDriverBusPosition().then(setBus).catch(() => setServiceError('Aucun bus affecté ou impossible de charger le service.'));
    fetchDriverRecommendations().then(setRecommandations).catch(() => setServiceError('Impossible de charger les consignes du chauffeur.'));
    const unsubscribeBuses = subscribeToBuses((position) => {
      setBus((current) => current?.busId === position.busId ? position : current);
    });
    const unsubscribeNotifications = subscribeToNotifications(auth.token, (notification) =>
      setNotifications((items) => [notification, ...items].slice(0, 5)));
    return () => {
      unsubscribeBuses();
      unsubscribeNotifications();
    };
  }, [auth.token]);
  const historySince = useMemo(() => getTripStartTime(historyPeriod, customDate), [historyPeriod, customDate]);
  useEffect(() => {
    if (activeSection !== 'mes-trajets') return;
    let active = true;
    setHistoryError('');
    let firstLoad = true;
    const loadHistory = () => {
      if (firstLoad) setHistoryLoading(true);
      fetchDriverPositionHistory(historySince)
        .then((positions) => {
          if (active) {
            setHistory(positions);
            if (firstLoad) setSelectedTripId(null);
          }
        })
        .catch(() => {
          if (active) setHistoryError('Impossible de charger l’historique des positions.');
        })
        .finally(() => {
          if (active && firstLoad) setHistoryLoading(false);
          firstLoad = false;
        });
    };
    loadHistory();
    const refresh = window.setInterval(loadHistory, 30000);
    return () => {
      active = false;
      window.clearInterval(refresh);
    };
  }, [activeSection, historySince]);
  useEffect(() => {
    if (!sharing || !bus) return;
    const send = () => navigator.geolocation.getCurrentPosition(
      (location) => void updateDriverPosition({ busId: bus.busId, latitude: location.coords.latitude, longitude: location.coords.longitude, vitesseKmh: Math.max(0, (location.coords.speed ?? 0) * 3.6) }),
      () => setServiceError('Position GPS indisponible. Autorisez la géolocalisation pour partager votre position.'),
    );
    send();
    const interval = window.setInterval(send, 5000);
    return () => window.clearInterval(interval);
  }, [sharing, bus]);
  const occupancy = bus && bus.capacite > 0 ? Math.round((bus.nbPassagers / bus.capacite) * 100) : 0;
  async function toggleFullStatus() {
    if (!bus) return;
    setServiceError('');
    try {
      setBus(await updateBusFullStatus(bus.busId, !bus.complet));
    } catch {
      setServiceError('Impossible de mettre à jour le statut de remplissage du bus.');
    }
  }
  function togglePositionSharing() {
    setServiceError('');
    if (!sharing && !navigator.geolocation) {
      setServiceError('La géolocalisation n’est pas disponible sur cet appareil.');
      return;
    }
    setSharing((active) => !active);
  }
  const trips = useMemo(() => getDriverTrips(history), [history]);
  const selectedTrip = trips.find((trip) => trip.id === selectedTripId) ?? trips[0] ?? null;
  const totalDuration = trips.reduce((total, trip) => total + trip.durationMinutes, 0);
  const totalDistance = trips.reduce((total, trip) => total + trip.distanceKm, 0);
  const mapBus = !selectedTrip && historyPeriod === 'today' ? bus : null;
  const notificationRows = [
    ...notifications.map((message, index) => ({
      id: `live-${index}-${message}`,
      title: 'Notification en direct',
      message,
      date: new Date(),
      warning: true,
    })),
    ...recommandations.map((recommendation) => ({
      id: `recommendation-${recommendation.id}`,
      title: recommendation.type.replace(/_/g, ' '),
      message: recommendation.description,
      date: new Date(recommendation.dateCreation),
      warning: recommendation.type.includes('AUGMENTER'),
    })),
  ].sort((first, second) => second.date.getTime() - first.date.getTime());
  if (activeSection === 'consignes') {
    return <>
      <section className="driver-page-heading" id="consignes">
        <div className="driver-trip-title"><Bell size={22} /><div><h1>Mes notifications</h1><p>Consignes de service et notifications reçues.</p></div></div>
        <button className="driver-notifications-back" type="button" onClick={() => onNavigate('chauffeur')}><Home size={14} />Retour à l’accueil</button>
      </section>
      <section className="card driver-notifications-page">
        {notificationRows.length === 0
          ? <p className="driver-trip-empty">Aucune notification pour le moment.</p>
          : notificationRows.map((notification) => (
            <article className="driver-notification-row" key={notification.id}>
              <span className={`driver-notification-icon ${notification.warning ? 'warning' : 'info'}`}>
                {notification.warning ? <CircleAlert size={15} /> : <Info size={15} />}
              </span>
              <span><strong>{notification.title}</strong><small>{notification.message}</small></span>
              <time>{notification.date.toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</time>
            </article>
          ))}
      </section>
    </>;
  }
  if (activeSection === 'mes-trajets') {
    return <>
      {(serviceError || historyError) && <p className="driver-service-error" role="alert">{serviceError || historyError}</p>}
      <section className="driver-page-heading" id="mes-trajets">
        <div className="driver-trip-title"><MapPin size={22} /><div><h1>Mes trajets</h1><p>Consultez vos trajets, suivez votre activité et votre historique.</p></div></div>
        <div className="driver-trip-periods" role="tablist" aria-label="Période des trajets">
          {([
            ['today', 'Aujourd’hui'],
            ['week', '7 derniers jours'],
            ['month', 'Ce mois'],
            ['custom', 'Personnalisé'],
          ] as const).map(([period, label]) => (
            <button key={period} type="button" role="tab" aria-selected={historyPeriod === period}
              className={historyPeriod === period ? 'active' : ''}
              onClick={() => setHistoryPeriod(period)}>
              <CalendarDays size={13} />{label}
            </button>
          ))}
          {historyPeriod === 'custom' && <input aria-label="Choisir une date" type="date" value={customDate} max={getLocalDateInputValue(new Date())}
            onChange={(event) => setCustomDate(event.target.value)} />}
        </div>
      </section>
      <section className="driver-trip-stats" aria-label="Résumé de l’activité">
        <article className="card driver-trip-stat"><span className="driver-trip-stat-icon blue"><BusFront size={19} /></span><div><span>Trajets enregistrés</span><strong>{historyLoading ? '…' : trips.length}</strong><small>sur la période</small></div></article>
        <article className="card driver-trip-stat"><span className="driver-trip-stat-icon purple"><Clock3 size={19} /></span><div><span>Temps de conduite</span><strong>{historyLoading ? '…' : formatDuration(totalDuration)}</strong><small>durée des positions suivies</small></div></article>
        <article className="card driver-trip-stat"><span className="driver-trip-stat-icon orange"><Route size={19} /></span><div><span>Distance enregistrée</span><strong>{historyLoading ? '…' : `${totalDistance.toFixed(1)} km`}</strong><small>estimée depuis le GPS</small></div></article>
        <article className="card driver-trip-stat"><span className={`driver-trip-stat-icon ${sharing ? 'green' : 'blue'}`}><CheckCircle2 size={19} /></span><div><span>Statut du service</span><strong>{sharing ? 'En cours' : bus ? 'En pause' : 'Indisponible'}</strong><small>{bus ? `Ligne ${bus.ligneNumero ?? '—'}` : 'Aucun bus affecté'}</small></div></article>
      </section>
      <section className="driver-trip-content">
        <article className="card driver-trip-map-card">
          <div className="card-heading">
            <div className="driver-card-heading"><MapPin size={19} /><div><h2>Itinéraire et positions GPS</h2><span className="eyebrow">{selectedTrip ? `${selectedTrip.points[0].immatriculation} · Ligne ${selectedTrip.points[0].ligneNumero ?? '—'}` : 'Parcours de la ligne et positions enregistrées'}</span></div></div>
            <span className={`driver-trip-status ${sharing ? 'active' : ''}`}><i />{sharing ? 'En cours' : 'En pause'}</span>
          </div>
          <CarteHistoriqueChauffeur
            points={selectedTrip?.points ?? []}
            bus={mapBus}
            ligneNumero={selectedTrip?.points[0].ligneNumero ?? mapBus?.ligneNumero ?? bus?.ligneNumero}
          />
          {selectedTrip && <div className="driver-trip-map-footer"><span><Clock3 size={14} />{formatDuration(selectedTrip.durationMinutes)}</span><span><Route size={14} />{selectedTrip.distanceKm.toFixed(1)} km enregistrés</span></div>}
        </article>
        <article className="card driver-trip-history">
          <div className="card-heading"><div className="driver-card-heading"><Clock3 size={18} /><h2>Historique de mes trajets</h2></div><span className="driver-history-count">{trips.length} trajet{trips.length > 1 ? 's' : ''}</span></div>
          <div className="driver-trip-list" aria-live="polite">
            {historyLoading && <p className="driver-trip-empty">Chargement de l’historique…</p>}
            {!historyLoading && trips.length === 0 && <p className="driver-trip-empty">Aucun trajet enregistré sur cette période.</p>}
            {!historyLoading && trips.map((trip) => (
              <button type="button" key={trip.id} className={`driver-trip-history-row ${selectedTrip?.id === trip.id ? 'selected' : ''}`}
                onClick={() => setSelectedTripId(trip.id)}>
                <span className="driver-history-icon"><BusFront size={15} /></span>
                <span className="driver-history-main"><strong>{trip.start.toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}</strong><small>Ligne {trip.points[0].ligneNumero ?? '—'} · {trip.points[0].immatriculation}</small><small>{trip.points.length} positions GPS</small></span>
                <span className="driver-history-metrics"><strong><Clock3 size={12} />{formatDuration(trip.durationMinutes)}</strong><small><Route size={12} />{trip.distanceKm.toFixed(1)} km</small><small>{trip.start.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} – {trip.end.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</small></span>
              </button>
            ))}
          </div>
        </article>
      </section>
      <aside className="driver-trip-tip"><span>✦</span><div><strong>Bonne route !</strong><small>Votre historique reflète les positions GPS enregistrées pendant le partage.</small></div><BusFront size={34} /></aside>
    </>;
  }
  return <>
    {serviceError && <p className="driver-service-error" role="alert">{serviceError}</p>}
    <section className="driver-stats-grid" aria-label="Indicateurs de service">
      <article className="card driver-stat-card"><span className="driver-stat-icon"><BusFront size={20} /></span><div><span className="stat-label">Bus affecté</span><strong>{bus?.immatriculation ?? '—'}</strong><small>{bus ? `Ligne ${bus.ligneNumero ?? '—'}` : 'Aucun bus en service'}</small></div><span className="driver-stat-arrow">›</span></article>
      <article className="card driver-stat-card"><span className="driver-occupancy-ring" style={{ background: `conic-gradient(#18a558 ${Math.min(100, occupancy)}%, #e8eef7 0)` }}><span>{bus ? `${occupancy}%` : '—'}</span></span><div><span className="stat-label">Remplissage</span><strong>{bus ? `${bus.nbPassagers} / ${bus.capacite} voyageurs` : '—'}</strong></div><span className="driver-stat-arrow">›</span></article>
      <article className="card driver-stat-card"><span className="driver-stat-icon purple"><Gauge size={20} /></span><div><span className="stat-label">Vitesse actuelle</span><strong>{bus ? `${Math.round(bus.vitesseKmh)} km/h` : '—'}</strong><small>{bus ? 'En déplacement' : 'Données indisponibles'}</small></div><span className="driver-stat-arrow">›</span></article>
      <article className="card driver-stat-card"><span className="driver-stat-icon orange"><MapPin size={20} /></span><div><span className="stat-label">Prochain arrêt</span><strong>{sharing ? 'En déplacement' : 'En pause'}</strong><small>{sharing ? 'Position partagée' : 'Partage désactivé'}</small></div></article>
    </section>
    <section className="driver-dashboard-grid" id="mes-trajets">
      <div className="card driver-map-card" id="map">
        <div className="card-heading"><div className="driver-card-heading"><MapPin size={19} /><div><h2>Carte en temps réel</h2><span className="eyebrow">Suivez votre bus sur le réseau</span></div></div><span className="driver-live-badge"><i /> En direct <span className="driver-live-waves">◔</span></span></div>
        <RealtimeMap />
      </div>
      <div className="driver-side-column">
        <section className="card driver-service-card" id="mon-service">
          <div className="card-heading"><div className="driver-service-heading"><Wrench size={20} /><div><h2>Mon service</h2></div></div><span className={`driver-service-state ${sharing ? 'is-active' : ''}`}><i />{sharing ? 'Actif' : 'En pause'}</span></div>
          <div className="driver-service-actions">
            <div className="driver-assigned-bus" id="profil"><span><BusFront size={17} /></span><strong>{bus ? `${bus.immatriculation} · Ligne ${bus.ligneNumero ?? '—'}` : 'Aucun bus affecté'}</strong></div>
            <p><CheckCircle2 size={15} />{sharing ? 'Votre position est partagée avec les voyageurs.' : 'Activez le partage pour apparaître sur la carte.'}</p>
            <button className="driver-primary-action" onClick={togglePositionSharing} disabled={!bus}><Send size={15} />{sharing ? 'Arrêter le partage GPS' : 'Partager ma position'}</button>
            <button id="parametres" className={`full-button ${bus?.complet ? 'selected' : ''}`} onClick={() => void toggleFullStatus()} disabled={!bus}>
              {bus?.complet ? <><CircleAlert size={15} /> Bus complet</> : <><MapPin size={15} /> Places disponibles</>}
            </button>
          </div>
        </section>
        <section className="card driver-recommendations" id="consignes">
          <div className="card-heading"><div className="driver-notifications-heading"><Bell size={17} /><h2>Notifications utiles</h2></div><button className="driver-see-all" type="button" onClick={() => onNavigate('consignes')}>Voir tout <span>→</span></button></div>
          <div className="notification-list">
            {notifications.map((notification, index) => <div className="driver-notification-row" key={`${notification}-${index}`}><span className="driver-notification-icon warning"><CircleAlert size={15} /></span><span>{notification}</span><time>À l’instant</time></div>)}
            {recommandations.map((recommendation) => <div className="driver-notification-row" key={recommendation.id}>
              <span className={`driver-notification-icon ${recommendation.type.includes('AUGMENTER') ? 'warning' : 'info'}`}>
                {recommendation.type.includes('AUGMENTER') ? <CircleAlert size={15} /> : <Info size={15} />}
              </span>
              <span><strong>{recommendation.type.replace(/_/g, ' ')}</strong><small>{recommendation.description}</small></span>
              <time>{new Date(recommendation.dateCreation).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</time>
            </div>)}
            {recommandations.length === 0 && notifications.length === 0 && <p className="driver-no-notifications">Aucune notification pour le moment.</p>}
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