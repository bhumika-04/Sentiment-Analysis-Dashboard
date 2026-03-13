import re
import nltk
from nltk.corpus import stopwords
from nltk.stem import WordNetLemmatizer
from nltk.tokenize import word_tokenize

# Download required NLTK data
for resource in ['punkt', 'punkt_tab', 'stopwords', 'wordnet', 'omw-1.4']:
    nltk.download(resource, quiet=True)

lemmatizer = WordNetLemmatizer()

# Keep negation words — they flip sentiment
_NEGATIONS = {
    'not', 'no', 'never', 'neither', 'nor', 'nothing',
    'nobody', 'nowhere', 'hardly', 'barely', 'scarcely',
    "n't", 'without', 'against'
}

_STOP_WORDS = set(stopwords.words('english')) - _NEGATIONS


def preprocess_text(text: str) -> str:
    """
    Full NLP preprocessing pipeline:
      1. Lowercase
      2. Remove URLs, HTML tags, special characters
      3. Tokenize
      4. Remove stopwords (preserving negations)
      5. Lemmatize
    Returns a cleaned string ready for TF-IDF vectorization.
    """
    # Lowercase
    text = text.lower()

    # Remove URLs
    text = re.sub(r'https?://\S+|www\.\S+', '', text)

    # Remove HTML tags
    text = re.sub(r'<[^>]+>', '', text)

    # Expand common contractions before removing punctuation
    contractions = {
        "won't": "will not", "can't": "cannot", "n't": " not",
        "'re": " are", "'s": " is", "'d": " would",
        "'ll": " will", "'ve": " have", "'m": " am"
    }
    for pattern, replacement in contractions.items():
        text = text.replace(pattern, replacement)

    # Keep only letters and spaces
    text = re.sub(r'[^a-z\s]', '', text)

    # Tokenize
    tokens = word_tokenize(text)

    # Remove stopwords (keep negations)
    tokens = [t for t in tokens if t not in _STOP_WORDS and len(t) > 1]

    # Lemmatize
    tokens = [lemmatizer.lemmatize(t) for t in tokens]

    return ' '.join(tokens)
