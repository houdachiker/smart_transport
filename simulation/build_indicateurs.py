"""Construit le tableau des indicateurs de la ligne L50.

À placer dans le dossier simulation (à côté du dossier data), puis :
    py build_indicateurs.py
Résultat : indicateurs_L50.csv
Résumé principal : resume_indicateurs_L50.csv
"""
import glob, re, os
import xml.etree.ElementTree as ET
import pandas as pd

DATA = os.environ.get("DATA_DIR", "data")
OUT = os.environ.get("OUT_CSV", "indicateurs_L50.csv")
OUT_RESUME = os.environ.get("OUT_SUMMARY", "resume_indicateurs_L50.csv")
SCENARIOS_ATTENDUS = {"S0", "S1", "S2"}
GRAINES_ATTENDUES = set(range(1, 11))

# Les 4 arrêts étudiés, dans l'ordre le long de la ligne L50
ARRETS = {
    "-12186575494": (1, "Complexe Mohammed V"),
    "3843049028":   (2, "Lycée Ibn Tofail"),
    "-10222392806": (3, "112 Bd d'Anfa"),
    "-10222392803": (4, "Rue Washington"),
}
NB_ARRETS = len(ARRETS)
NB_BUS = 6

morceaux = []
for chemin in sorted(glob.glob(os.path.join(DATA, "stops_*_seed*.xml"))):
    m = re.fullmatch(r"stops_(S\d)_seed(\d+)\.xml", os.path.basename(chemin))
    if m is None:
        print("Fichier ignoré (nom inattendu) :", os.path.basename(chemin))
        continue
    scenario, graine = m.group(1), int(m.group(2))
    if scenario not in SCENARIOS_ATTENDUS or graine not in GRAINES_ATTENDUES:
        print("Fichier hors périmètre ignoré :", os.path.basename(chemin))
        continue
    racine = ET.parse(chemin).getroot()
    d = pd.DataFrame([dict(e.attrib) for e in racine if e.tag == "stopinfo"])
    d = d[d["id"].str.startswith("pt_bus_L50") & d["busStop"].isin(ARRETS)].copy()
    for c in ("started", "ended", "delay"):
        d[c] = d[c].astype(float)
    d["scenario"], d["graine"] = scenario, graine
    d["bus"] = d["id"].str.extract(r":0\.(\d+)")[0].astype(int)
    d["num_arret"] = d["busStop"].map(lambda s: ARRETS[s][0])
    d["nom_arret"] = d["busStop"].map(lambda s: ARRETS[s][1])
    d = d.rename(columns={"busStop": "id_arret", "started": "arrivee_s",
                          "ended": "depart_s", "delay": "retard_s"})
    d["temps_arret_s"] = d["depart_s"] - d["arrivee_s"]
    d = d.sort_values(["bus", "num_arret"])
    # temps de trajet depuis l'arrêt étudié précédent (départ -> arrivée)
    d["temps_trajet_s"] = d["arrivee_s"] - d.groupby("bus")["depart_s"].shift(1)
    # intervalle : écart d'arrivée avec le bus précédent au même arrêt
    d = d.sort_values(["num_arret", "bus"])
    d["intervalle_s"] = d.groupby("num_arret")["arrivee_s"].diff()
    morceaux.append(d[["scenario", "graine", "bus", "num_arret", "nom_arret",
                       "id_arret", "arrivee_s", "depart_s", "temps_arret_s",
                       "retard_s", "temps_trajet_s", "intervalle_s"]])

sortie = pd.concat(morceaux).sort_values(["scenario", "graine", "bus", "num_arret"])

# Marquage des données incomplètes
sortie["bus_complet"] = (sortie.groupby(["scenario", "graine", "bus"])["num_arret"]
                         .transform("nunique") == NB_ARRETS)
bus_ok = (sortie[sortie["bus_complet"]].groupby(["scenario", "graine"])["bus"].nunique())
sortie["simulation_complete"] = (sortie.set_index(["scenario", "graine"]).index
                                 .map(bus_ok).fillna(0).values == NB_BUS)

sortie.to_csv(OUT, index=False)
print(len(sortie), "lignes ->", OUT)
resume = sortie.groupby(["scenario", "graine"]).agg(
    passages=("bus", "size"), simulation_complete=("simulation_complete", "first"))
print("Simulations incomplètes (attendu : 24 passages) :")
print(resume[~resume["simulation_complete"]])

# Les moyennes principales ne doivent utiliser que les simulations complètes.
completes = sortie[sortie["simulation_complete"]].copy()
resume_principal = completes.groupby("scenario").agg(
    simulations=("graine", "nunique"),
    passages=("bus", "size"),
    retard_moyen_s=("retard_s", "mean"),
    temps_arret_moyen_s=("temps_arret_s", "mean"),
    intervalle_moyen_s=("intervalle_s", "mean"),
).reset_index()
resume_principal[["retard_moyen_s", "temps_arret_moyen_s",
                  "intervalle_moyen_s"]] = resume_principal[
    ["retard_moyen_s", "temps_arret_moyen_s", "intervalle_moyen_s"]
].round(2)
resume_principal.to_csv(OUT_RESUME, index=False)
print(len(resume_principal), "scénarios résumés ->", OUT_RESUME)