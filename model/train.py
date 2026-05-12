import csv
import os
from collections import Counter
from pathlib import Path
from joblib import dump
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from model.model_utils import clean_text

BASE_PATH = Path(__file__).resolve().parent
PROJECT_ROOT = BASE_PATH.parent
DATA_DIR = PROJECT_ROOT / "data"
ARTIFACTS_DIR = BASE_PATH / "artifacts"
ARTIFACTS_DIR.mkdir(parents=True, exist_ok=True)
MODEL_PATH = ARTIFACTS_DIR / "news_logreg.joblib"
VECTORIZER_PATH = ARTIFACTS_DIR / "tfidf_vectorizer.joblib"

TEXT_COLUMNS = ["text", "content", "article", "body", "full_text", "claim", "news"]
TITLE_COLUMNS = ["title", "headline", "judul"]
LABEL_COLUMNS = ["label", "label_binary", "classification", "class", "target", "verdict", "category", "status", "is_hoax"]


def normalize_label(value):
    label = str(value or "").strip().lower()

    hoax_values = {"0", "fake", "false", "hoax", "misinformation", "disinformation", "palsu"}
    valid_values = {"1", "real", "true", "valid", "trusted", "credible", "benar", "fakta"}
    verification_values = {"need verification", "unverified", "unknown", "unclear", "perlu verifikasi"}

    if label in hoax_values:
        return "HOAX"
    if label in valid_values:
        return "VALID"
    if label in verification_values:
        return "NEED VERIFICATION"
    return None


def get_delimiter(path):
    if path.suffix.lower() == ".tsv":
        return "\t"
    return ","


def first_existing_key(row, candidates):
    lower_to_actual = {key.lower().strip(): key for key in row.keys()}
    for candidate in candidates:
        actual = lower_to_actual.get(candidate)
        if actual:
            return actual
    return None


def combine_text(row):
    title_key = first_existing_key(row, TITLE_COLUMNS)
    text_key = first_existing_key(row, TEXT_COLUMNS)
    parts = []

    if title_key and row.get(title_key):
        parts.append(row[title_key])
    if text_key and row.get(text_key):
        parts.append(row[text_key])

    return " ".join(parts).strip()


def read_csv_samples(path, default_label=None):
    samples = []
    with path.open("r", encoding="utf-8-sig", newline="") as csv_file:
        reader = csv.DictReader(csv_file, delimiter=get_delimiter(path))
        if not reader.fieldnames:
            return samples

        label_key = first_existing_key({name: "" for name in reader.fieldnames}, LABEL_COLUMNS)

        for row in reader:
            text = combine_text(row)
            if not text:
                continue

            label = default_label
            if label_key:
                normalized_label_key = label_key.lower().strip()
                if normalized_label_key == "is_hoax":
                    label = "HOAX" if str(row.get(label_key, "")).strip() == "1" else "VALID"
                elif normalized_label_key == "label_binary":
                    label = "VALID" if str(row.get(label_key, "")).strip() == "1" else "HOAX"
                else:
                    label = normalize_label(row.get(label_key))

            if not label:
                continue

            cleaned = clean_text(text)
            if len(cleaned) < 20:
                continue

            samples.append((cleaned, label))

    return samples


def load_dataset_samples():
    dataset_path = os.getenv("DATASET_PATH")
    if dataset_path:
        path = Path(dataset_path)
        if not path.exists():
            raise FileNotFoundError(f"DATASET_PATH not found: {path}")
        return read_csv_samples(path)

    fake_path = DATA_DIR / "Fake.csv"
    true_path = DATA_DIR / "True.csv"
    samples = []

    if fake_path.exists() and true_path.exists():
        samples.extend(read_csv_samples(fake_path, "HOAX"))
        samples.extend(read_csv_samples(true_path, "VALID"))

    default_path = DATA_DIR / "news_dataset.csv"
    if default_path.exists():
        samples.extend(read_csv_samples(default_path))

    for path in sorted(DATA_DIR.glob("*")):
        if path.name in {"Fake.csv", "True.csv", "news_dataset.csv"}:
            continue
        if path.suffix.lower() not in {".csv", ".tsv"}:
            continue
        file_samples = read_csv_samples(path)
        if file_samples:
            print(f"Loaded {len(file_samples)} rows from {path}")
            samples.extend(file_samples)

    return samples


def build_training_set():
    dataset_samples = load_dataset_samples()
    if not dataset_samples:
        raise FileNotFoundError(
            "No real CSV dataset found. Add data/news_dataset.csv, add both "
            "data/Fake.csv and data/True.csv, or set DATASET_PATH to a CSV file."
        )

    counts = Counter(label for _, label in dataset_samples)
    print(f"Loaded real dataset: {len(dataset_samples)} rows")
    print(f"Label counts: {dict(counts)}")
    return [text for text, _ in dataset_samples], [label for _, label in dataset_samples]


def train_and_save_model():
    texts, labels = build_training_set()
    vectorizer = TfidfVectorizer(max_features=20000, ngram_range=(1, 2), min_df=2)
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
