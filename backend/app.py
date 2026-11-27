import csv
import math
import os
import sqlite3
from functools import wraps
from pathlib import Path
from datetime import datetime, timedelta, timezone

import jwt
from flask import Flask, jsonify, request
from flask_cors import CORS
from werkzeug.security import check_password_hash, generate_password_hash

app = Flask(__name__)
allowed_origins = os.getenv("CORS_ORIGINS", "*")
CORS(app, resources={r"/*": {"origins": allowed_origins}})

BASE_DIR = Path(__file__).resolve().parent
DATA_FILE = BASE_DIR / "Fertilizer Prediction.csv"
DATABASE_FILE = BASE_DIR / os.getenv("DATABASE_FILE", "fertilizer.db")
JWT_SECRET = os.getenv("JWT_SECRET", "change-this-secret-before-production")


def get_db():
    connection = sqlite3.connect(DATABASE_FILE)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():
    with get_db() as connection:
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT NOT NULL UNIQUE,
                password_hash TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS recommendations (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL,
                temperature REAL,
                humidity REAL,
                moisture REAL,
                soil_type TEXT,
                crop_type TEXT,
                nitrogen REAL,
                potassium REAL,
                phosphorous REAL,
                zip_code TEXT,
                fertilizer TEXT NOT NULL,
                recommendation TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id)
            );

            CREATE TABLE IF NOT EXISTS contact_messages (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER,
                first_name TEXT NOT NULL,
                last_name TEXT NOT NULL,
                email TEXT NOT NULL,
                message TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY (user_id) REFERENCES users(id)
            );
            """
        )


initialize_database()


def create_token(user_id):
    return jwt.encode(
        {
            "sub": str(user_id),
            "exp": datetime.now(timezone.utc) + timedelta(days=7),
            "iat": datetime.now(timezone.utc),
        },
        JWT_SECRET,
        algorithm="HS256",
    )


def require_auth(handler):
    @wraps(handler)
    def wrapper(*args, **kwargs):
        authorization = request.headers.get("Authorization", "")
        if not authorization.startswith("Bearer "):
            return jsonify({"error": "Authentication is required."}), 401

        token = authorization.split(" ", 1)[1].strip()
        try:
            payload = jwt.decode(token, JWT_SECRET, algorithms=["HS256"])
            user_id = int(payload["sub"])
        except (jwt.InvalidTokenError, KeyError, TypeError, ValueError):
            return jsonify({"error": "Invalid or expired authentication token."}), 401

        return handler(user_id, *args, **kwargs)

    return wrapper


def optional_user_id():
    authorization = request.headers.get("Authorization", "")
    if not authorization.startswith("Bearer "):
        return None
    try:
        payload = jwt.decode(
            authorization.split(" ", 1)[1].strip(),
            JWT_SECRET,
            algorithms=["HS256"],
        )
        return int(payload["sub"])
    except (jwt.InvalidTokenError, KeyError, TypeError, ValueError):
        return None


def load_data():
    with DATA_FILE.open("r", encoding="utf-8-sig", newline="") as csv_file:
        return list(csv.DictReader(csv_file))


FERTILIZER_DATA = load_data()


def parse_number(payload, field, label, minimum, maximum):
    value = payload.get(field)
    try:
        number = float(value)
    except (TypeError, ValueError):
        raise ValueError(f"{label} must be a number.")

    if not math.isfinite(number) or number < minimum or number > maximum:
        raise ValueError(f"{label} must be between {minimum} and {maximum}.")
    return number


@app.route("/")
def home():
    return jsonify({"service": "Fertilizer Recommendation API", "status": "running"})


@app.route("/health")
def health():
    return jsonify({"status": "ok"})


@app.route("/signup", methods=["POST"])
def signup():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "A JSON request body is required."}), 400

    name = str(data.get("name", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))
    if not name or not email or not password:
        return jsonify({"error": "Name, email, and password are required."}), 400
    if len(password) < 6:
        return jsonify({"error": "Password must be at least 6 characters."}), 400

    try:
        with get_db() as connection:
            cursor = connection.execute(
                "INSERT INTO users (name, email, password_hash, created_at) VALUES (?, ?, ?, ?)",
                (name, email, generate_password_hash(password), datetime.now(timezone.utc).isoformat()),
            )
            user_id = cursor.lastrowid
    except sqlite3.IntegrityError:
        return jsonify({"error": "An account with this email already exists."}), 409

    return jsonify({
        "token": create_token(user_id),
        "user": {"id": user_id, "name": name, "email": email},
    }), 201


@app.route("/login", methods=["POST"])
def login():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "A JSON request body is required."}), 400

    email = str(data.get("email", "")).strip().lower()
    password = str(data.get("password", ""))
    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    with get_db() as connection:
        user = connection.execute(
            "SELECT id, name, email, password_hash FROM users WHERE email = ?",
            (email,),
        ).fetchone()

    if user is None or not check_password_hash(user["password_hash"], password):
        return jsonify({"error": "Invalid email or password."}), 401

    return jsonify({
        "token": create_token(user["id"]),
        "user": {"id": user["id"], "name": user["name"], "email": user["email"]},
    })


@app.route("/recommend", methods=["POST"])
@require_auth
def recommend_fertilizer(user_id):
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "A JSON request body is required."}), 400

    try:
        temperature = parse_number(data, "temperature", "Temperature", 0, 60)
        humidity = parse_number(data, "humidity", "Humidity", 0, 100)
        moisture = parse_number(data, "moisture", "Moisture", 0, 100)
        nitrogen = parse_number(data, "nitrogen", "Nitrogen", 0, 300)
        potassium = parse_number(data, "potassium", "Potassium", 0, 300)
        phosphorous = parse_number(data, "phosphorous", "Phosphorous", 0, 300)
    except ValueError as error:
        return jsonify({"error": str(error)}), 400

    soil_type = str(data.get("soilType", "")).strip()
    crop_type = str(data.get("cropType", "")).strip()
    if not soil_type or not crop_type:
        return jsonify({"error": "Soil type and crop type are required."}), 400

    input_values = (temperature, humidity, moisture, nitrogen, potassium, phosphorous)
    ranges = (60, 100, 100, 300, 300, 300)

    def distance(row):
        row_values = tuple(
            float(row[column])
            for column in (
                "Temparature",
                "Humidity ",
                "Moisture",
                "Nitrogen",
                "Potassium",
                "Phosphorous",
            )
        )
        numeric_distance = math.sqrt(
            sum(
                ((value - row_value) / range_value) ** 2
                for value, row_value, range_value in zip(input_values, row_values, ranges)
            )
        )
        categorical_penalty = 0
        if row["Crop_Type"].casefold() != crop_type.casefold():
            categorical_penalty += 0.35
        if row["Soil_Type"].casefold() != soil_type.casefold():
            categorical_penalty += 0.35
        return numeric_distance + categorical_penalty

    match = min(FERTILIZER_DATA, key=distance)
    fertilizer = match["Fertilizer_Name"]
    recommendation = (
        f"Recommended fertilizer for {crop_type} in {soil_type} soil "
        f"is {fertilizer}."
    )

    with get_db() as connection:
        connection.execute(
            """
            INSERT INTO recommendations (
                user_id, temperature, humidity, moisture, soil_type, crop_type,
                nitrogen, potassium, phosphorous, zip_code, fertilizer,
                recommendation, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                user_id,
                temperature,
                humidity,
                moisture,
                soil_type,
                crop_type,
                nitrogen,
                potassium,
                phosphorous,
                str(data.get("zipCode", "")).strip(),
                fertilizer,
                recommendation,
                datetime.now(timezone.utc).isoformat(),
            ),
        )

    return jsonify(
        {
            "recommendation": recommendation,
            "fertilizer": fertilizer,
            "cropType": crop_type,
            "soilType": soil_type,
        }
    )


@app.route("/my/recommendations", methods=["GET"])
@require_auth
def recommendation_history(user_id):
    with get_db() as connection:
        rows = connection.execute(
            """
            SELECT id, temperature, humidity, moisture, soil_type, crop_type,
                   nitrogen, potassium, phosphorous, zip_code, fertilizer,
                   recommendation, created_at
            FROM recommendations
            WHERE user_id = ?
            ORDER BY id DESC
            """,
            (user_id,),
        ).fetchall()

    return jsonify({"recommendations": [dict(row) for row in rows]})


@app.route("/contact", methods=["POST"])
def contact():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"error": "A JSON request body is required."}), 400

    first_name = str(data.get("firstName", "")).strip()
    last_name = str(data.get("lastName", "")).strip()
    email = str(data.get("email", "")).strip().lower()
    message = str(data.get("message", "")).strip()
    if not first_name or not last_name or not email or not message:
        return jsonify({"error": "First name, last name, email, and message are required."}), 400

    with get_db() as connection:
        connection.execute(
            """
            INSERT INTO contact_messages (
                user_id, first_name, last_name, email, message, created_at
            ) VALUES (?, ?, ?, ?, ?, ?)
            """,
            (
                optional_user_id(),
                first_name,
                last_name,
                email,
                message,
                datetime.now(timezone.utc).isoformat(),
            ),
        )

    return jsonify({"message": "Thank you for contacting us."}), 201


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", "5000")), debug=False)
