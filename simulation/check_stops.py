import sys
import re, pandas as pd

KEEP = {
    "-12186575494": "Complexe Mohammed V",
    "3843049028":   "Lycée Ibn Tofail",
    "-10222392806": "112 Bd d'Anfa",
    "-10222392803": "Rue Washington",
}

scen = sys.argv[1] if len(sys.argv) > 1 else "S0"
seed = sys.argv[2] if len(sys.argv) > 2 else "1"
s = open(f"data/stops_{scen}_seed{seed}.xml", encoding="utf8").read()

rows = re.findall(r'<stopinfo id="([^"]+)"[^>]*started="([\d.]+)" ended="([\d.]+)"[^>]*busStop="([^"]+)"', s)
df = pd.DataFrame(rows, columns=["bus_id", "arrivee_s", "depart_s", "stop_id"])
df["arrivee_s"] = df.arrivee_s.astype(float)
df["depart_s"] = df.depart_s.astype(float)

df = df[df.bus_id.str.startswith("pt_bus_L50") & df.stop_id.isin(KEEP)]
df["arret"] = df.stop_id.map(KEEP)
print(df.sort_values(["bus_id", "arrivee_s"]).to_string(index=False))
print(len(df), "passages sur les 4 arrêts")