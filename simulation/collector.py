import os, sys, csv
import random, copy
import xml.etree.ElementTree as ET
if 'SUMO_HOME' in os.environ:
    sys.path.append(os.path.join(os.environ['SUMO_HOME'], 'tools'))
else:
    sys.exit("SUMO_HOME non défini")
import traci

# ---------- Paramètres : py collector.py SCENARIO SEED SCALE [gui] ----------
SCENARIO = sys.argv[1] if len(sys.argv) > 1 else "S0"
SEED     = sys.argv[2] if len(sys.argv) > 2 else "1"
SCALE    = sys.argv[3] if len(sys.argv) > 3 else "1.0"
GUI      = len(sys.argv) > 4 and sys.argv[4] == "gui"

LOG_EVERY = 5      # un point GPS toutes les 5 s simulées
MAX_TIME  = int(os.environ.get("MAX_TIME", "4500"))  # durée enregistrée (s)

HERE = os.path.dirname(os.path.abspath(__file__))
CFG  = os.path.join(HERE, "scenario_base", "osm_pfa.sumocfg")
DATA = os.path.join(HERE, "data")
os.makedirs(DATA, exist_ok=True)

def make_cars(scale, seed):
    """Multiplie (ou réduit) uniquement les voitures, jamais les bus."""
    src = os.path.join(HERE, "scenario_base", "osm.passenger.trips.xml")
    dst = os.path.join(DATA, f"cars_x{scale}_seed{seed}.xml")
    rnd = random.Random(int(seed))
    tree = ET.parse(src)
    root = tree.getroot()
    others, trips = [], []
    for el in list(root):
        (trips if el.tag == "trip" else others).append(el)
    new = []
    for t in trips:
        n = int(scale)
        if rnd.random() < scale - n:
            n += 1
        for i in range(n):
            c = copy.deepcopy(t)
            if i > 0:
                c.set("id", f"{t.get('id')}_c{i}")
                c.set("depart", f"{float(t.get('depart')) + rnd.uniform(0, 10):.2f}")
            new.append(c)
    new.sort(key=lambda e: float(e.get("depart")))
    for el in list(root):
        root.remove(el)
    root.attrib.clear()
    for el in others + new:
        root.append(el)
    tree.write(dst, encoding="utf-8", xml_declaration=True)
    return dst

def make_pt_bunching(extra=540, bus_index=1, stop_id="-12186575494"):
    """S2 : le bus `bus_index` de la L50 reste `extra` s de plus à l'arrêt `stop_id`."""
    src = os.path.join(HERE, "scenario_base", "osm_pt.rou.xml")
    dst = os.path.join(DATA, f"pt_S2_seed{SEED}.rou.xml")
    tree = ET.parse(src)
    root = tree.getroot()
    route = [r for r in root.findall("route") if r.get("id") == "pt_bus_L50:0"][0]
    flow  = [f for f in root.findall("flow")  if f.get("id") == "pt_bus_L50:0"][0]
    stops = route.findall("stop")
    for s in stops:
        route.remove(s)
    root.remove(flow)
    begin = float(flow.get("begin"))
    end = float(flow.get("end"))
    period = float(flow.get("period"))
    k, depart = 0, begin
    while depart < end:
        v = ET.Element("vehicle", {"id": f"pt_bus_L50:0.{k}", "type": "pt_bus_L50",
                                   "route": "pt_bus_L50:0",
                                   "depart": f"{depart:.2f}", "line": "L50:0"})
        for s in stops:
            dur = float(s.get("duration"))
            if k == bus_index and s.get("busStop") == stop_id:
                dur += extra
            ET.SubElement(v, "stop", {"busStop": s.get("busStop"),
                                      "duration": f"{dur:.0f}",
                                      "until": f"{float(s.get('until')) + depart:.2f}"})
        root.append(v)
        k += 1
        depart += period
    fixed  = [e for e in root if e.tag in ("vType", "route")]
    movers = [e for e in root if e.tag not in ("vType", "route")]
    movers.sort(key=lambda e: float(e.get("depart") or e.get("begin")))
    for e in list(root):
        root.remove(e)
    root.attrib.clear()
    for e in fixed + movers:
        root.append(e)
    tree.write(dst, encoding="utf-8", xml_declaration=True)
    return dst

CARS = make_cars(float(SCALE), SEED)
PT   = os.path.join(HERE, "scenario_base", "osm_pt.rou.xml")
if SCENARIO == "S2":
    if int(SEED) <= 2:
        # seeds 1 et 2 : le cas déjà testé (bus 0.1, Complexe Mohammed V, +540 s)
        V_EXTRA, V_BUS, V_STOP = 540, 1, "-12186575494"
    else:
        # seeds suivantes : bus bloqué, arrêt et durée différents (choisis par la seed)
        rv = random.Random(1000 + int(SEED))
        V_EXTRA = rv.choice([360, 450, 540])
        V_BUS   = rv.choice([1, 2, 3])
        V_STOP  = rv.choice(["-12186575494", "3843049028", "-10222392806"])
    PT = make_pt_bunching(extra=V_EXTRA, bus_index=V_BUS, stop_id=V_STOP)
    with open(os.path.join(DATA, "s2_variantes.csv"), "a", encoding="utf-8") as vf:
        vf.write(f"{SEED},{V_BUS},{V_STOP},{V_EXTRA}\n")
    print(f"S2 variante : bus 0.{V_BUS} retenu {V_EXTRA}s en plus à {V_STOP}")

STOPS_XML = os.path.join(DATA, f"stops_{SCENARIO}_seed{SEED}.xml")
OUT_CSV   = os.path.join(DATA, f"gps_{SCENARIO}_seed{SEED}.csv")

binary = "sumo-gui" if GUI else "sumo"
cmd = [binary, "-c", CFG,
       "--seed", SEED, "--route-files", f"{CARS},{PT}",
       "--time-to-teleport", "-1", "--no-warnings",
       "--stop-output", STOPS_XML]
if GUI:
    cmd += ["--start", "--quit-on-end"]

traci.start(cmd)

with open(OUT_CSV, "w", newline="", encoding="utf-8") as f:
    w = csv.writer(f)
    w.writerow(["scenario", "seed", "time", "bus_id", "line",
                "lat", "lon", "speed_kmh", "edge_id", "dist_m",
                "passengers", "stopped", "next_stop"])
    step = 0
    while (traci.simulation.getMinExpectedNumber() > 0
           and traci.simulation.getTime() < MAX_TIME):
        traci.simulationStep()
        step += 1
        if step % LOG_EVERY:
            continue
        t = traci.simulation.getTime()
        for vid in traci.vehicle.getIDList():
            if not vid.startswith("pt_bus"):      # ignore voitures et faux bus
                continue
            line = vid.split("_")[2].split(":")[0]   # "pt_bus_L50:0.0" -> "L50"
            x, y = traci.vehicle.getPosition(vid)
            lon, lat = traci.simulation.convertGeo(x, y)
            stops = traci.vehicle.getNextStops(vid)
            nxt = stops[0][2] if stops else ""
            w.writerow([
                SCENARIO, SEED, t, vid, line,
                round(lat, 6), round(lon, 6),
                round(traci.vehicle.getSpeed(vid) * 3.6, 1),
                traci.vehicle.getRoadID(vid),
                round(traci.vehicle.getDistance(vid), 1),
                traci.vehicle.getPersonNumber(vid),
                int(traci.vehicle.isStopped(vid)),
                nxt,
            ])
traci.close()
print("GPS    :", OUT_CSV)
print("Arrêts :", STOPS_XML)