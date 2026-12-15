"""prepare_data.py : prepare les donnees SUMO (ligne L50, 4 arrets) pour l'application.

Emplacement : smart-transport/scripts/prepare_data.py
Lancement   : py scripts/prepare_data.py   (depuis la racine smart-transport)
Entree      : data/raw/   (gps_S*_seed*.csv, stops_S*_seed*.xml, s2_variantes.csv)
Sortie      : data/processed/
    stops.csv          les 4 arrets (nom, coordonnees, distance sur la ligne)
    gps_L50.csv        positions des 6 bus de L50 (simulations completes)
    arrivals.csv       un passage bus/arret par ligne (verite terrain de l'ETA)
    headways.csv       intervalles entre bus, Rh et marquage du bunching observe
    perturbations.csv  verite terrain de S2 (sans doublon)
    excluded.csv       simulations ecartees et raison
"""
import re
import sys
from pathlib import Path
import xml.etree.ElementTree as ET

import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
OUT = ROOT / "data" / "processed"

LINE = "L50"
H_SCHED = 600.0          # intervalle theorique (s)
RH_BUNCHING = 0.25       # bunching si Rh <= 0.25
RH_CRITICAL = 0.15       # critique si Rh < 0.15
N_BUS = 6
SCENARIOS = ("S0", "S1", "S2")

# Les 4 arrets etudies, dans l'ordre du parcours : id -> (rang, nom)
STOPS = {
    "-12186575494": (1, "Complexe Mohammed V"),
    "3843049028":   (2, "Lycée Ibn Tofail"),
    "-10222392806": (3, "112 Bd d'Anfa"),
    "-10222392803": (4, "Rue Washington"),
}
N_STOPS = len(STOPS)
BUS_RE = re.compile(r"pt_bus_L50:0\.(\d+)$")


def sim_key(path: Path):
    m = re.search(r"_(S\d)_seed(\d+)\.", path.name)
    return (m.group(1), int(m.group(2))) if m else None


def read_arrivals(path: Path, scenario: str, seed: int) -> pd.DataFrame:
    root = ET.parse(path).getroot()
    rows = []
    for e in root:
        if e.tag != "stopinfo":
            continue
        m = BUS_RE.match(e.get("id", ""))
        stop = e.get("busStop")
        if not m or stop not in STOPS:
            continue
        rank, name = STOPS[stop]
        arr, dep = float(e.get("started")), float(e.get("ended"))
        rows.append({
            "scenario": scenario, "seed": seed, "bus": int(m.group(1)),
            "stop_id": stop, "stop_seq": rank, "stop_name": name,
            "arrival_s": arr, "departure_s": dep,
            "dwell_s": dep - arr, "delay_s": float(e.get("delay", 0)),
        })
    return pd.DataFrame(rows)


def main() -> int:
    if not RAW.exists():
        print(f"Dossier introuvable : {RAW}")
        return 1
    OUT.mkdir(parents=True, exist_ok=True)

    gps_files = {sim_key(p): p for p in RAW.glob("gps_S*_seed*.csv") if sim_key(p)}
    xml_files = {sim_key(p): p for p in RAW.glob("stops_S*_seed*.xml") if sim_key(p)}
    keys = sorted(k for k in set(gps_files) & set(xml_files) if k[0] in SCENARIOS)

    arrivals, gps_parts, excluded = [], [], []
    for scenario, seed in keys:
        arr = read_arrivals(xml_files[(scenario, seed)], scenario, seed)
        gps = pd.read_csv(gps_files[(scenario, seed)], dtype={"next_stop": str})
        gps = gps[gps["line"] == LINE]

        n_bus_gps = gps["bus_id"].nunique()
        per_bus = arr.groupby("bus")["stop_seq"].nunique() if len(arr) else pd.Series(dtype=int)
        n_complete = int((per_bus == N_STOPS).sum())
        if n_bus_gps != N_BUS or n_complete != N_BUS:
            excluded.append({
                "scenario": scenario, "seed": seed, "passages": len(arr),
                "bus_complets": n_complete, "bus_gps": n_bus_gps,
                "raison": f"simulation incomplete ({len(arr)} passages au lieu de {N_BUS * N_STOPS})",
            })
            continue

        gps = gps.copy()
        gps["bus"] = gps["bus_id"].str.extract(r":0\.(\d+)")[0].astype(int)
        gps_parts.append(gps[["scenario", "seed", "time", "bus", "lat", "lon",
                              "speed_kmh", "dist_m", "stopped", "next_stop"]])
        arrivals.append(arr)

    if not arrivals:
        print("Aucune simulation complete trouvee.")
        return 1

    gps_all = pd.concat(gps_parts, ignore_index=True)
    arr_all = (pd.concat(arrivals, ignore_index=True)
               .sort_values(["scenario", "seed", "bus", "stop_seq"]))

    # --- stops.csv : coordonnees et distance sur la ligne (depuis S0, bus a l'arret)
    s0 = gps_all[(gps_all["scenario"] == "S0") & (gps_all["stopped"] == 1)]
    s0 = s0[s0["next_stop"].isin(STOPS)]
    stops = (s0.groupby("next_stop")
             .agg(lat=("lat", "mean"), lon=("lon", "mean"),
                  dist_on_line_m=("dist_m", "median"), n_points=("lat", "size"))
             .reset_index().rename(columns={"next_stop": "stop_id"}))
    stops["stop_seq"] = stops["stop_id"].map(lambda s: STOPS[s][0])
    stops["stop_name"] = stops["stop_id"].map(lambda s: STOPS[s][1])
    stops = stops.sort_values("stop_seq")[["stop_seq", "stop_id", "stop_name", "lat", "lon",
                                           "dist_on_line_m", "n_points"]].round(6)

    # --- headways.csv : intervalle entre bus successifs a chaque arrêt
    hw = arr_all.sort_values(["scenario", "seed", "stop_seq", "bus"]).copy()
    hw["headway_s"] = hw.groupby(["scenario", "seed", "stop_seq"])["arrival_s"].diff()
    hw["rh"] = hw["headway_s"] / H_SCHED
    hw = hw.dropna(subset=["headway_s"]).copy()
    hw["leading_bus"] = hw["bus"] - 1
    hw["is_bunching"] = (hw["rh"] <= RH_BUNCHING).astype(int)
    hw["severity"] = "NONE"
    hw.loc[(hw["rh"] <= RH_BUNCHING), "severity"] = "MEDIUM"
    hw.loc[(hw["rh"] < RH_CRITICAL), "severity"] = "CRITICAL"
    hw = hw[["scenario", "seed", "stop_seq", "stop_name", "leading_bus", "bus",
             "arrival_s", "headway_s", "rh", "is_bunching", "severity"]].rename(
        columns={"bus": "trailing_bus"}).round(3)

    # --- perturbations.csv : verite terrain S2, sans doublon
    pert = pd.DataFrame(columns=["seed", "held_bus", "stop_id", "stop_name",
                                 "extra_s", "hold_arrival_s"])
    pfile = RAW / "s2_variantes.csv"
    if pfile.exists():
        pv = pd.read_csv(pfile, header=None, dtype={2: str},
                         names=["seed", "held_bus", "stop_id", "extra_s"])
        pv = pv.drop_duplicates(subset="seed", keep="last").sort_values("seed")
        pv["stop_name"] = pv["stop_id"].map(lambda s: STOPS.get(s, (0, "?"))[1])
        a = arr_all[arr_all["scenario"] == "S2"][["seed", "bus", "stop_id", "arrival_s"]]
        pv = pv.merge(a, left_on=["seed", "held_bus", "stop_id"],
                      right_on=["seed", "bus", "stop_id"], how="left")
        pv = pv.rename(columns={"arrival_s": "hold_arrival_s"})
        pert = pv[["seed", "held_bus", "stop_id", "stop_name", "extra_s", "hold_arrival_s"]]
        bunch_seeds = set(hw[(hw["scenario"] == "S2") & (hw["is_bunching"] == 1)]["seed"])
        pert = pert.assign(bunching_observed=pert["seed"].isin(bunch_seeds).astype(int))

    # --- ecriture
    stops.to_csv(OUT / "stops.csv", index=False)
    gps_all.to_csv(OUT / "gps_L50.csv", index=False)
    arr_all.to_csv(OUT / "arrivals.csv", index=False)
    hw.to_csv(OUT / "headways.csv", index=False)
    pert.to_csv(OUT / "perturbations.csv", index=False)
    pd.DataFrame(excluded, columns=["scenario", "seed", "passages", "bus_complets",
                                    "bus_gps", "raison"]).to_csv(OUT / "excluded.csv", index=False)

    # --- bilan
    sims = arr_all.groupby("scenario")["seed"].nunique()
    print("=== Bilan ===")
    print("Simulations retenues :", sims.to_dict())
    print("Passages par simulation :", N_BUS * N_STOPS)
    print("Simulations ecartees :", [(e['scenario'], e['seed']) for e in excluded] or "aucune")
    print("Lignes gps_L50.csv :", len(gps_all))
    print("Bunching observe (Rh <= 0.25) par scenario :",
          hw.groupby("scenario")["is_bunching"].sum().to_dict())
    if len(pert):
        print("Seeds S2 avec bunching observe :",
              sorted(pert[pert["bunching_observed"] == 1]["seed"].tolist()))
    print("\nArrets :")
    print(stops.to_string(index=False))
    print("\nFichiers ecrits dans", OUT)
    return 0


if __name__ == "__main__":
    sys.exit(main())