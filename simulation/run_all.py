import os, sys, subprocess, time

SEEDS = range(1, 11)                         # seeds 1 à 10
SCENARIOS = [("S0", "1.0"), ("S1", "2.0"), ("S2", "1.0")]
EXTRA = [("S1", "2.0", 11)]                  # runs supplémentaires : (scénario, échelle, seed)

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = os.path.join(HERE, "data")

# Liste de toutes les simulations à faire
jobs = [(scen, scale, seed) for seed in SEEDS for scen, scale in SCENARIOS]
jobs += EXTRA

total = len(jobs)
t0 = time.time()
for n, (scen, scale, seed) in enumerate(jobs, start=1):
    stops = os.path.join(DATA, f"stops_{scen}_seed{seed}.xml")
    gps = os.path.join(DATA, f"gps_{scen}_seed{seed}.csv")
    if os.path.exists(stops) and os.path.exists(gps):
        print(f"[{n}/{total}] {scen} seed {seed} : déjà fait, ignoré")
        continue
    print(f"[{n}/{total}] {scen} seed {seed} : lancement...", flush=True)
    r = subprocess.run([sys.executable, "collector.py", scen, str(seed), scale],
                       cwd=HERE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    ok = r.returncode == 0
    print(f"[{n}/{total}] {scen} seed {seed} : {'terminé' if ok else 'ERREUR'}"
          f" ({(time.time() - t0) / 60:.0f} min écoulées)", flush=True)

print("Toutes les simulations sont finies.")