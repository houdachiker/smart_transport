# ML - Smart Transport Casablanca

Module de Machine Learning pour la prediction des temps d'arrivee (ETA) du reseau de transport urbain de Casablanca.

## Installation

```bash
pip install -r requirements.txt
```

## Utilisation

### Entrainement du modele

```bash
python ml/scripts/train_eta.py
```

Ce script :
- Charge les donnees depuis `data/`
- Prepare les features (heure, jour, distance, ligne, passagers)
- Entraine un modele RandomForestRegressor
- Affiche les metriques MAE et R2
- Sauvegarde le modele dans `ml/models/eta_model.joblib`

### Prediction ETA

```bash
python ml/scripts/predict_eta.py <stop_id>
```

Exemple :
```bash
python ml/scripts/predict_eta.py 3
```

Cela predit l'ETA pour l'arret avec l'identifiant 3 (Maarif).

## Structure

```
ml/
  requirements.txt       # Dependances Python
  README.md              # Ce fichier
  models/
    .gitkeep             # Placeholder pour le dossier des modeles
    eta_model.joblib     # Modele entraine (genere par train_eta.py)
  scripts/
    __init__.py          # Package Python
    train_eta.py         # Script d'entrainement
    predict_eta.py       # Script de prediction
```

## Features utilisees

| Feature         | Description                                |
|-----------------|--------------------------------------------|
| hour            | Heure du depart (0-23)                     |
| day_of_week     | Jour de la semaine (0=lundi, 6=dimanche)   |
| is_peak_hour    | Heure de pointe (7h-9h ou 17h-19h)        |
| distance_km     | Distance du segment de route en km         |
| line_id         | Identifiant de la ligne de transport       |
| passenger_count | Nombre de passagers                        |
