import re

try:
    from ftfy import fix_text
except ImportError:
    fix_text = None

STOP_WORDS = {
    "a", "an", "and", "are", "as", "at", "be", "because", "been", "before", "but", "by", "for",
    "from", "has", "have", "he", "in", "is", "it", "its", "of", "on", "or", "that", "the", "this",
    "to", "was", "were", "will", "with", "you", "your", "i", "we", "us", "our", "not", "so",
    "can", "may", "should", "could", "would", "shall", "do", "does", "did", "what", "when", "where",
    "who", "how", "which", "while", "than", "then", "them", "they", "their", "there", "these"
}


def clean_text(text: str) -> str:
    text = text or ""
    if fix_text:
        text = fix_text(text)
    text = text.lower()
    text = re.sub(r"https?://\S+", " ", text)
    text = re.sub(r"[^a-z0-9\s]", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    words = [token for token in text.split() if token not in STOP_WORDS]
    return " ".join(words)
