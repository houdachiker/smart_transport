"""
train_eta.py - Entrainement du modele de prediction ETA
Reseau de transport urbain de Casablanca
"""

import os
import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestRegressor
from sklearn.model_selection import train_test_split
from sklearn.metrics import mean_absolute_error, r2_score
import joblib


def load_data():
    """Charge les donnees CSV depuis le dossier data/."""
    base_dir = os.path.join(os.path.dirname(__file__), '..', '..', 'data')
    trips = pd.read_csv(os.path.join(base_dir, 'trips.csv'))
    routes = pd.read_csv(os.path.join(base_dir, 'routes.csv'))
    stops = pd.read_csv(os.path.join(base_dir, 'stops.csv'))
    lines = pd.read_csv(os.path.join(base_dir, 'lines.csv'))
    return trips, routes, stops, lines


def prepare_features(trips, routes):
    """Prepare les features pour l'entrainement."""
    trips['departure_time'] = pd.to_datetime(trips['departure_time'])
    trips['arrival_time'] = pd.to_datetime(trips['arrival_time'])

    # Calcul de la duree reelle en minutes
    trips['actual_duration_min'] = (
        (trips['arrival_time'] - trips['departure_time']).dt.total_seconds() / 60
    )

    # Features temporelles
    trips['hour'] = trips['departure_time'].dt.hour
    trips['day_of_week'] = trips['departure_time'].dt.dayofweek
    trips['is_peak_hour'] = trips['hour'].apply(
        lambda h: 1 if (7 <= h <= 9) or (17 <= h <= 19) else 0
    )

    # Jointure avec les routes pour obtenir la distance
    route_lookup = {}
    for _, route in routes.iterrows():
        key = (route['origin_stop_id'], route['destination_stop_id'])
        route_lookup[key] = route['distance_km']

    trips['distance_km'] = trips.apply(
        lambda row: route_lookup.get(
            (row['departure_stop_id'], row['arrival_stop_id']), 5.0
        ),
        axis=1,
    )

    feature_columns = ['hour', 'day_of_week', 'is_peak_hour', 'distance_km',
                       'line_id', 'passenger_count']
    target_column = 'actual_duration_min'

    X = trips[feature_columns]
    y = trips[target_column]

    return X, y


def train_model(X, y):
    """Entraine un RandomForestRegressor et evalue les performances."""
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    model = RandomForestRegressor(
        n_estimators=100,
        max_depth=10,
        random_state=42,
        n_jobs=-1,
    )
    model.fit(X_train, y_train)

    # Evaluation
    y_pred = model.predict(X_test)
    mae = mean_absolute_error(y_test, y_pred)
    r2 = r2_score(y_test, y_pred)

    print("=== Resultats de l'entrainement ===")
    print(f"Taille du jeu d'entrainement : {len(X_train)}")
    print(f"Taille du jeu de test         : {len(X_test)}")
    print(f"MAE (Mean Absolute Error)     : {mae:.2f} minutes")
    print(f"R2 Score                      : {r2:.4f}")
    print()

    # Importance des features
    feature_importance = pd.Series(
        model.feature_importances_, index=X.columns
    ).sort_values(ascending=False)
    print("=== Importance des features ===")
    for feat, imp in feature_importance.items():
        print(f"  {feat:20s} : {imp:.4f}")

    return model


def save_model(model):
    """Sauvegarde le modele entraine dans ml/models/."""
    models_dir = os.path.join(os.path.dirname(__file__), '..', 'models')
    os.makedirs(models_dir, exist_ok=True)
    model_path = os.path.join(models_dir, 'eta_model.joblib')
    joblib.dump(model, model_path)
    print(f"\nModele sauvegarde dans : {os.path.abspath(model_path)}")


def main():
    print("Chargement des donnees...")
    trips, routes, stops, lines = load_data()
    print(f"  {len(trips)} trajets charges")
    print(f"  {len(routes)} routes chargees")
    print(f"  {len(stops)} arrets charges")
    print(f"  {len(lines)} lignes chargees")
    print()

    print("Preparation des features...")
    X, y = prepare_features(trips, routes)
    print(f"  {len(X)} echantillons avec {X.shape[1]} features")
    print()

    print("Entrainement du modele...")
    model = train_model(X, y)

    save_model(model)
    print("\nTermine.")


if __name__ == '__main__':
    main()
