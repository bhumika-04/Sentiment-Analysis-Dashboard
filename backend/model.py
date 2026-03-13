import os
import joblib
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.metrics import accuracy_score, classification_report

from preprocess import preprocess_text

MODEL_PATH = os.path.join(os.path.dirname(__file__), 'sentiment_model.pkl')

# Confidence thresholds for neutral classification
POSITIVE_THRESHOLD = 0.60
NEGATIVE_THRESHOLD = 0.40


class SentimentAnalyzer:
    """
    Sentiment analysis model using TF-IDF vectorization
    and Logistic Regression classification.
    """

    def __init__(self):
        self.pipeline = None

    # ------------------------------------------------------------------
    # Pipeline construction
    # ------------------------------------------------------------------

    def _build_pipeline(self):
        self.pipeline = Pipeline([
            ('tfidf', TfidfVectorizer(
                max_features=15000,
                ngram_range=(1, 2),   # unigrams + bigrams
                min_df=2,
                max_df=0.95,
                sublinear_tf=True,    # apply log normalization to TF
                strip_accents='unicode',
            )),
            ('clf', LogisticRegression(
                C=1.0,
                max_iter=1000,
                solver='lbfgs',
                class_weight='balanced',
                random_state=42,
            ))
        ])

    # ------------------------------------------------------------------
    # Training
    # ------------------------------------------------------------------

    def train(self, texts: list, labels: list) -> 'SentimentAnalyzer':
        """Preprocess texts and fit the pipeline."""
        print("Preprocessing texts...")
        processed = [preprocess_text(t) for t in texts]
        print(f"Fitting model on {len(processed)} samples...")
        self._build_pipeline()
        self.pipeline.fit(processed, labels)
        return self

    # ------------------------------------------------------------------
    # Evaluation
    # ------------------------------------------------------------------

    def evaluate(self, texts: list, labels: list) -> dict:
        """Return accuracy and full classification report."""
        processed = [preprocess_text(t) for t in texts]
        preds = self.pipeline.predict(processed)
        acc = accuracy_score(labels, preds)
        report = classification_report(labels, preds, output_dict=True)
        return {'accuracy': acc, 'report': report}

    # ------------------------------------------------------------------
    # Prediction
    # ------------------------------------------------------------------

    def predict(self, text: str) -> dict:
        """
        Predict sentiment for a single text.

        Returns:
            {
                'sentiment': 'positive' | 'negative' | 'neutral',
                'confidence': float (0–1),
                'probabilities': {'positive': float, 'negative': float}
            }
        """
        processed = preprocess_text(text)
        classes = list(self.pipeline.classes_)
        proba = self.pipeline.predict_proba([processed])[0]
        prob_dict = {cls: float(p) for cls, p in zip(classes, proba)}

        # Map binary (pos/neg) probabilities to a 3-class output
        pos_prob = prob_dict.get('positive', 0.0)

        if pos_prob >= POSITIVE_THRESHOLD:
            sentiment = 'positive'
            confidence = pos_prob
        elif pos_prob <= NEGATIVE_THRESHOLD:
            sentiment = 'negative'
            confidence = 1.0 - pos_prob
        else:
            sentiment = 'neutral'
            confidence = 1.0 - abs(pos_prob - 0.5) * 2   # highest near 0.5

        return {
            'sentiment': sentiment,
            'confidence': round(confidence, 4),
            'probabilities': prob_dict,
        }

    # ------------------------------------------------------------------
    # Persistence
    # ------------------------------------------------------------------

    def save(self, path: str = MODEL_PATH):
        joblib.dump(self.pipeline, path)
        print(f"Model saved → {path}")

    def load(self, path: str = MODEL_PATH) -> 'SentimentAnalyzer':
        self.pipeline = joblib.load(path)
        return self

    def is_trained(self) -> bool:
        return self.pipeline is not None
