from pathlib import Path
from joblib import dump
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from model.model_utils import clean_text

BASE_PATH = Path(__file__).resolve().parent
ARTIFACTS_DIR = BASE_PATH / "artifacts"
ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
MODEL_PATH = ARTIFACTS_DIR / "news_logreg.joblib"
VECTORIZER_PATH = ARTIFACTS_DIR / "tfidf_vectorizer.joblib"


def build_training_set():
    samples = [
        ("The administration announced a new economic package after months of planning.", "VALID"),
        ("Scientists confirm that global temperatures rose by 0.8 degrees in the past year.", "VALID"),
        ("A well-known news outlet published an investigative report about local public policy.", "VALID"),
        ("The mayor signed the law after public review and committee approval.", "VALID"),
        ("The health department reminds citizens to get vaccinated against the seasonal flu.", "VALID"),
        ("An online story claims that a miracle cure for diabetes was found overnight.", "HOAX"),
        ("Fake photos show celebrities endorsing political candidates without consent.", "HOAX"),
        ("A viral rumor says that drinking bleach prevents infections.", "HOAX"),
        ("The phantom virus story claims a new disease appears in shopping malls.", "HOAX"),
        ("A bogus headline alleges that the moon landing was fabricated by the government.", "HOAX"),
        ("Reports are unclear and require further verification from multiple sources.", "NEED VERIFICATION"),
        ("The article only cites anonymous social media posts and no official confirmation.", "NEED VERIFICATION"),
        ("Local witnesses offer conflicting accounts about the incident so verification is needed.", "NEED VERIFICATION"),
        ("The claim is dramatic, but no experts have confirmed the details yet.", "NEED VERIFICATION"),
        ("The post provides a single source without editorial review or fact checking.", "NEED VERIFICATION")
    ]
    return [clean_text(text) for text, _ in samples], [label for _, label in samples]


def train_and_save_model():
    texts, labels = build_training_set()
    vectorizer = TfidfVectorizer(max_features=5000, ngram_range=(1, 2))
    model = LogisticRegression(max_iter=1200, class_weight="balanced")

    X = vectorizer.fit_transform(texts)
    model.fit(X, labels)

    dump(model, MODEL_PATH)
    dump(vectorizer, VECTORIZER_PATH)

    print(f"Saved model to {MODEL_PATH}")
    print(f"Saved vectorizer to {VECTORIZER_PATH}")
    return MODEL_PATH, VECTORIZER_PATH


if __name__ == "__main__":
    train_and_save_model()
