from pathlib import Path
from joblib import load
from .model_utils import clean_text
from .train import train_and_save_model

BASE_PATH = Path(__file__).resolve().parent
MODEL_PATH = BASE_PATH / "artifacts" / "news_logreg.joblib"
VECTORIZER_PATH = BASE_PATH / "artifacts" / "tfidf_vectorizer.joblib"


class ModelPredictor:
    def __init__(self):
        self.model = None
        self.vectorizer = None
        self.load_model()

    def ensure_artifacts(self):
        if not MODEL_PATH.exists() or not VECTORIZER_PATH.exists():
            train_and_save_model()

    def load_model(self):
        self.ensure_artifacts()
        self.model = load(MODEL_PATH)
        self.vectorizer = load(VECTORIZER_PATH)

    def predict(self, text: str):
        cleaned = clean_text(text)
        if not cleaned:
            return "NEED VERIFICATION", 0.0

        features = self.vectorizer.transform([cleaned])
        probabilities = self.model.predict_proba(features)[0]
        best_index = int(probabilities.argmax())
        label = self.model.classes_[best_index]
        return str(label), float(probabilities[best_index])
