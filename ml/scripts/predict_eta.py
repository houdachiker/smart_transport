"""
predict_eta.py - Prediction de l'ETA pour un arret donne
Reseau de transport urbain de Casablanca
"""

import os
import argparse
from datetime import datetime

import pandas as pd
import joblib


def load_model():
    """Charge le modele entraine."""
    model_path = os.path.join(
        os.path.dirname(__file__), '..', 'models', 'eta_model.joblib'
    )
    if not os.path.exists(model_path):
        raise FileNotFoundError(
            f"Modele introuvable : {model_path}\n"
            "Executez d'abord train_eta.py pour entrainer le modele."
        )
    return joblib.load(model_path)


def load_stops():
    """Charge la liste des arrets."""
    stops_path = os.path.join(
        os.path.dirname(__file__), '..', '..', 'data', 'stops.csv'
    )
    return pd.read_csv(stops_path)


def load_routes():
    """Charge les routes."""
    routes_path = os.path.join(
        os.path.dirname(__file__), '..', '..', 'data', 'routes.csv'
    )
    return pd.read_csv(routes_path)


def predict_eta(model, stop_id, stops, routes):
    """Predit l'ETA pour un arret donne."""
    stop = stops[stops['id'] == stop_id]
    if stop.empty:
        raise ValueError(f"Arret avec id={stop_id} introuvable.")

    stop_info = stop.iloc[0]
    line_id = stop_info['line_id']

    # Chercher une route qui arrive a cet arret
    route = routes[routes['destination_stop_id'] == stop_id]
    if route.empty:
        # Chercher une route qui part de cet arret
        route = routes[routes['origin_stop_id'] == stop_id]

    distance_km = route.iloc[0]['distance_km'] if not route.empty else 5.0

    now = datetime.now()
    hour = now.hour
    day_of_week = now.weekday()
    is_peak_hour = 1 if (7 <= hour <= 9) or (17 <= hour <= 19) else 0
    passenger_count = 80  # estimation moyenne

    features = pd.DataFrame([{
        'hour': hour,
        'day_of_week': day_of_week,
        'is_peak_hour': is_peak_hour,
        'distance_km': distance_km,
        'line_id': line_id,
        'passenger_count': passenger_count,
    }])

    eta_minutes = model.predict(features)[0]
    return eta_minutes, stop_info, distance_km


def main():
    parser = argparse.ArgumentParser(
        description="Prediction ETA - Reseau de transport Casablanca"
    )
    parser.add_argument(
        'stop_id',
        type=int,
        help="ID de l'arret pour lequel predire l'ETA",
    )
    args = parser.parse_args()

    print("Chargement du modele...")
    model = load_model()

    stops = load_stops()
    routes = load_routes()

    print(f"Prediction de l'ETA pour l'arret {args.stop_id}...")
    eta, stop_info, distance = predict_eta(
        model, args.stop_id, stops, routes
    )

    print()
    print("=== Prediction ETA ===")
    print(f"  Arret       : {stop_info['name']} (id={stop_info['id']})")
    print(f"  Ligne       : {stop_info['line_id']}")
    print(f"  Distance    : {distance:.1f} km")
    print(f"  ETA estimee : {eta:.1f} minutes")
    print(f"  Heure actuelle : {datetime.now().strftime('%H:%M')}")


if __name__ == '__main__':
    main()
