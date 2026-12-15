import React, { FormEvent, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, BusFront, ClipboardList, LayoutDashboard, LogIn, Map, Settings, UserPlus, Users } from 'lucide-react';
import { api, AuthResponse, getAuthError, getStoredAuth, login, logout, register, Role } from './services/auth';
import { createBus, createLine, createStation, deleteBus, deleteLine, deleteStation, fetchNetwork, Bus, Ligne, Station } from './services/network';
import { BusPosition, fetchBusPositions, fetchEtas, subscribeToNotifications, updateBusFullStatus, updateDriverPosition, Eta } from './services/realtime';
import { Alerte, fetchOperations, markAlertHandled, Punctualite, Recommandation } from './services/operations';
import 'leaflet/dist/leaflet.css';
import './index.css';
import './App.css';
import RealtimeMap from './components/CarteReseau';
import { EspaceVoyageur } from './pages/voyageur/EspaceVoyageur';
import { EspaceAdmin } from './pages/admin/EspaceAdmin';
import { EspaceChauffeur } from './pages/chauffeur/EspaceChauffeur';

const roleLabels: Record<Role, string> = {
  ADMINISTRATEUR: 'Administrateur',
  GESTIONNAIRE: "Gestionnaire d'exploitation",
  CHAUFFEUR: 'Chauffeur',
  VOYAGEUR: 'Voyageur',
};

function Login({ onLogin }: { onLogin: (auth: AuthResponse) => void }) {
  const [isRegister, setIsRegister] = useState(false);
  const [role, setRole] = useState<Role>('ADMINISTRATEUR');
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

  return <main className="login-page">
    <form className="login-card" onSubmit={submit}>
      <div className="brand"><strong className="brand-mark">C</strong><span>CasaBus Smart</span></div>
      <h1>{isRegister ? 'Créer un compte voyageur' : 'Bienvenue sur votre réseau'}</h1>
      <p>{isRegister ? 'Inscrivez-vous pour suivre vos trajets.' : 'Connectez-vous pour accéder à votre espace de mobilité.'}</p>
      {isRegister && <label className="field">Nom complet<input required value={nom} onChange={(event) => setNom(event.target.value)} placeholder="Votre nom" /></label>}
      <label className="field">Adresse e-mail<input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="exemple@casabus.ma" /></label>
      <label className="field">Mot de passe<input required minLength={8} type="password" value={motDePasse} onChange={(event) => setMotDePasse(event.target.value)} placeholder="8 caractères minimum" /></label>
      {!isRegister && <label className="field">Espace utilisateur<select value={role} onChange={(event) => setRole(event.target.value as Role)}>
        {Object.entries(roleLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>}
      {error && <div className="form-error" role="alert">{error}</div>}
      <button className="primary-button" disabled={loading}>{loading ? 'Connexion...' : <><LogIn size={17} /> Se connecter</>}</button>
      <button type="button" className="secondary-button" onClick={() => { setIsRegister(!isRegister); setError(''); }}>
        {isRegister ? <><LogIn size={16} /> J'ai déjà un compte</> : <><UserPlus size={16} /> Créer un compte voyageur</>}
      </button>
      <div className="demo-note">Comptes de démonstration : mot de passe <strong>demo1234</strong>. L'espace sélectionné sert uniquement à guider l'interface ; le rôle réel provient du token serveur.</div>
    </form>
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
      {auth.role === 'CHAUFFEUR' && <DriverPanel />}
      {isAdmin && adminOpen && <AdminPanel onClose={() => setAdminOpen(false)} />}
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



function DriverPanel() {
  const [positions, setPositions] = useState<BusPosition[]>([]);
  const [sharing, setSharing] = useState(false);
  const [full, setFull] = useState(false);
  const bus = positions[0];
  useEffect(() => { fetchBusPositions().then(setPositions).catch(() => undefined); }, []);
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
  return <section className="driver-panel card"><div><h2>Espace chauffeur</h2><span className="eyebrow">{bus ? `${bus.immatriculation} · Ligne ${bus.ligneNumero ?? '-'}` : 'Aucun bus affecté'}</span></div><div className="driver-actions"><button className="secondary-button" onClick={() => setSharing(!sharing)} disabled={!bus}>{sharing ? 'Arrêter le partage' : 'Démarrer le partage'}</button><button className={`full-button ${full ? 'selected' : ''}`} onClick={() => { if (bus) { setFull(!full); void updateBusFullStatus(bus.busId, !full); } }} disabled={!bus}>{full ? 'Bus complet' : 'Places disponibles'}</button></div></section>;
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
  if (auth.role === 'ADMINISTRATEUR' || auth.role === 'GESTIONNAIRE') {
    return <EspaceAdmin auth={auth} onLogout={signOut} />;
  }
  if (auth.role === 'CHAUFFEUR') return <EspaceChauffeur auth={auth} onLogout={signOut} />;
  return <Dashboard auth={auth} onLogout={signOut} />;
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
