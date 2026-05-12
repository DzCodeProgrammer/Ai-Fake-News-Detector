import os
import sys
from pathlib import Path
from flask import Flask, request, jsonify

# Add parent directory to path so we can import model
sys.path.insert(0, str(Path(__file__).parent.parent))
from model.predictor import ModelPredictor

app = Flask(__name__)
model = ModelPredictor()

ALLOWED_ORIGINS = [origin.strip() for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:8000").split(",") if origin.strip()]


def is_origin_allowed(origin):
    if not origin:
        return True
    if origin in ALLOWED_ORIGINS:
        return True
    if origin.startswith("chrome-extension://"):
        return True
    return False


@app.after_request
def apply_cors(response):
    origin = request.headers.get("Origin")
    if is_origin_allowed(origin):
        response.headers["Access-Control-Allow-Origin"] = origin or "*"
        response.headers["Access-Control-Allow-Methods"] = "POST, OPTIONS"
        response.headers["Access-Control-Allow-Headers"] = "Content-Type"
        response.headers["Access-Control-Allow-Credentials"] = "true"
    return response


@app.route("/predict", methods=["POST", "OPTIONS"])
def predict():
    if request.method == "OPTIONS":
        return jsonify({"status": "ok"})

    payload = request.get_json(silent=True)
    if not payload or "text" not in payload:
        return jsonify({"error": "Missing required field: text"}), 400

    text = payload.get("text", "")
    if not isinstance(text, str):
        return jsonify({"error": "Text must be a string"}), 400

    text = text.strip()
    if not text:
        return jsonify({"error": "Text input is empty"}), 400

    text = text[:10000]
    label, confidence = model.predict(text)
    return jsonify({"label": label, "confidence": round(confidence, 4)})


@app.route("/health", methods=["GET"])
def health():
    return jsonify({"status": "ok"})


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8000, debug=False)
