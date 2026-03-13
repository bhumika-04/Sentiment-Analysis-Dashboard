# Sentiment Analysis Dashboard 🎯

A full-stack sentiment analysis web app built with Python (Flask) and vanilla JavaScript. Analyzes text sentiment as **Positive**, **Negative**, or **Neutral** using TF-IDF vectorization and Logistic Regression.

---

## Features

- **Chat Analysis** — type any text and get instant sentiment with confidence score
- **YouTube Analysis** — paste any YouTube URL to analyze comments (no API key needed)
- **Batch Analysis** — paste multiple texts or upload a `.txt`/`.csv` file
- **CSV Export** — download results as a CSV file
- **Charts** — donut chart, bar chart, confidence meter, word cloud
- **Dark / Light theme** toggle
- **Session stats** — track positive/negative/neutral counts live

---

## Tech Stack

**Backend**
- Python 3.10+
- Flask + Flask-CORS
- scikit-learn (TF-IDF + Logistic Regression)
- NLTK (tokenization, lemmatization, stopwords)
- youtube-comment-downloader

**Frontend**
- HTML, CSS, JavaScript (no frameworks)
- Chart.js
- WordCloud2.js

---

## Project Structure

```
Sentiment_Analysis/
├── backend/
│   ├── app.py              # Flask API (routes)
│   ├── model.py            # SentimentAnalyzer class
│   ├── preprocess.py       # NLP preprocessing pipeline
│   ├── train.py            # Model training script
│   ├── youtube_analyzer.py # YouTube comment fetcher
│   └── requirements.txt
└── frontend/
    ├── index.html
    ├── style.css
    └── script.js
```

---

## How to Run

**1. Install dependencies**
```bash
cd backend
pip install -r requirements.txt
```

**2. Train the model** (first time only)
```bash
python train.py
```
This downloads NLTK data and trains on the movie reviews corpus. Takes about a minute.

**3. Start the Flask server**
```bash
python app.py
```
Server runs on `http://localhost:5000`

**4. Open the frontend**

Open `frontend/index.html` in your browser.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/health` | Server and model status |
| POST | `/predict` | Analyze a single text |
| GET | `/history` | Last 50 analyzed texts |
| GET | `/stats` | Session sentiment statistics |
| POST | `/clear` | Clear session history |
| POST | `/youtube/analyze` | Analyze YouTube comments |
| POST | `/youtube/export/csv` | Export YouTube results as CSV |
| POST | `/batch/analyze` | Analyze multiple texts |
| POST | `/batch/export/csv` | Export batch results as CSV |

---

## Model Details

- **Dataset**: NLTK movie_reviews corpus (1000 positive + 1000 negative) + 150 hand-crafted neutral sentences
- **Vectorizer**: TF-IDF (15,000 features, unigrams + bigrams)
- **Classifier**: Logistic Regression (balanced class weights)
- **Accuracy**: ~87% on test set
- **Neutral detection**: based on confidence thresholds (pos prob between 0.40–0.60)

---

## Screenshots

> Chat Analysis — type text and see sentiment with confidence
> YouTube Analysis — paste a YouTube URL to analyze top comments
> Batch Analysis — analyze hundreds of texts at once

---

Built with Python · Flask · scikit-learn · NLTK
