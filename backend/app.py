"""
app.py — Flask REST API for the Sentiment Analysis Chatbot.

Endpoints:
  GET  /health           → server + model status
  POST /predict          → analyze a text snippet
  GET  /history          → last 50 chat entries
  GET  /stats            → session-level sentiment statistics
  POST /clear            → clear session history
"""

import os
import io
import re
import csv
import sys
from datetime import datetime
from flask import Flask, request, jsonify, Response
from flask_cors import CORS

from model import SentimentAnalyzer, MODEL_PATH

app = Flask(__name__)
CORS(app)

# In-memory session history
_history: list[dict] = []

# ---------------------------------------------------------------------------
# Model initialization — load saved model or train from scratch
# ---------------------------------------------------------------------------

analyzer = SentimentAnalyzer()


def _init_model():
    if os.path.exists(MODEL_PATH):
        print("Loading saved model...")
        analyzer.load(MODEL_PATH)
        print("Model ready.")
    else:
        print("No saved model found — starting training (this may take a minute)...")
        from train import train_model
        global analyzer
        analyzer = train_model()


_init_model()


# ---------------------------------------------------------------------------
# Routes
# ---------------------------------------------------------------------------

@app.route('/health', methods=['GET'])
def health():
    return jsonify({
        'status': 'ok',
        'model_loaded': analyzer.is_trained(),
        'history_size': len(_history),
    })


@app.route('/predict', methods=['POST'])
def predict():
    data = request.get_json(silent=True)
    if not data or 'text' not in data:
        return jsonify({'error': 'Request body must include a "text" field.'}), 400

    text = data['text'].strip()
    if not text:
        return jsonify({'error': 'Text must not be empty.'}), 400

    result = analyzer.predict(text)

    entry = {
        'id': len(_history) + 1,
        'text': text,
        'sentiment': result['sentiment'],
        'confidence': result['confidence'],
        'probabilities': result['probabilities'],
        'timestamp': datetime.now().isoformat(),
    }
    _history.append(entry)

    return jsonify(result)


@app.route('/history', methods=['GET'])
def history():
    return jsonify(_history[-50:])


@app.route('/stats', methods=['GET'])
def stats():
    if not _history:
        return jsonify({
            'total': 0,
            'positive': 0,
            'negative': 0,
            'neutral': 0,
            'avg_confidence': 0,
        })

    counts = {'positive': 0, 'negative': 0, 'neutral': 0}
    for entry in _history:
        counts[entry['sentiment']] += 1

    avg_conf = sum(e['confidence'] for e in _history) / len(_history)

    return jsonify({
        'total': len(_history),
        **counts,
        'avg_confidence': round(avg_conf, 4),
    })


@app.route('/clear', methods=['POST'])
def clear_history():
    _history.clear()
    return jsonify({'status': 'cleared', 'message': 'Session history cleared.'})


# ---------------------------------------------------------------------------
# YouTube Analysis Routes
# ---------------------------------------------------------------------------

@app.route('/youtube/analyze', methods=['POST'])
def analyze_youtube():
    data = request.get_json(silent=True) or {}
    url = data.get('url', '').strip()
    if not url:
        return jsonify({'error': 'No YouTube URL provided.'}), 400

    max_comments = min(int(data.get('max_comments', 200)), 500)

    try:
        from youtube_analyzer import fetch_comments, fetch_video_metadata, extract_video_id

        video_id = extract_video_id(url)
        if not video_id:
            return jsonify({'error': 'Invalid YouTube URL — could not find a video ID.'}), 400

        # Video metadata via oEmbed (no API key needed)
        metadata = fetch_video_metadata(video_id)

        # Fetch top comments
        comments, _ = fetch_comments(url, max_comments)
        if not comments:
            return jsonify({
                'error': 'No comments found. The video may have comments disabled.'
            }), 404

        # Analyse every comment
        results = []
        counts = {'positive': 0, 'negative': 0, 'neutral': 0}
        conf_sum = {'positive': 0.0, 'negative': 0.0, 'neutral': 0.0}

        for comment in comments:
            pred = analyzer.predict(comment)
            s = pred['sentiment']
            results.append({
                'text': comment,
                'sentiment': s,
                'confidence': round(pred['confidence'], 4),
            })
            counts[s] = counts.get(s, 0) + 1
            conf_sum[s] = conf_sum.get(s, 0.0) + pred['confidence']

        total = len(results)
        avg_conf_by_sentiment = {
            s: round(conf_sum[s] / counts[s], 4) if counts[s] else 0.0
            for s in ('positive', 'negative', 'neutral')
        }

        return jsonify({
            'video_id': video_id,
            'metadata': metadata,
            'total_comments': total,
            'results': results,
            'stats': {
                **counts,
                'total': total,
                'avg_confidence': round(
                    sum(r['confidence'] for r in results) / total, 4
                ),
                'avg_confidence_by_sentiment': avg_conf_by_sentiment,
            },
        })

    except (ImportError, ValueError) as exc:
        return jsonify({'error': str(exc)}), 400
    except Exception as exc:
        return jsonify({'error': f'Analysis failed: {exc}'}), 500


@app.route('/youtube/export/csv', methods=['POST'])
def export_youtube_csv():
    data = request.get_json(silent=True) or {}
    results    = data.get('results', [])
    video_title = data.get('video_title', 'youtube_analysis')

    output = io.StringIO()
    writer = csv.DictWriter(
        output,
        fieldnames=['#', 'comment', 'sentiment', 'confidence'],
    )
    writer.writeheader()
    for i, row in enumerate(results, 1):
        writer.writerow({
            '#':          i,
            'comment':    row.get('text', ''),
            'sentiment':  row.get('sentiment', ''),
            'confidence': f"{row.get('confidence', 0) * 100:.1f}%",
        })

    safe_name = re.sub(r'[^\w\-]', '_', video_title[:50])
    filename  = f'{safe_name}_sentiment.csv'

    return Response(
        output.getvalue(),
        mimetype='text/csv',
        headers={'Content-Disposition': f'attachment; filename="{filename}"'},
    )


# ---------------------------------------------------------------------------
# Batch Analysis Routes
# ---------------------------------------------------------------------------

@app.route('/batch/analyze', methods=['POST'])
def batch_analyze():
    data  = request.get_json(silent=True) or {}
    texts = data.get('texts', [])

    if not texts:
        return jsonify({'error': 'No texts provided.'}), 400
    if len(texts) > 500:
        return jsonify({'error': 'Maximum 500 texts per batch.'}), 400

    results = []
    counts  = {'positive': 0, 'negative': 0, 'neutral': 0}

    for raw in texts:
        text = str(raw).strip()
        if not text:
            continue
        pred = analyzer.predict(text)
        s    = pred['sentiment']
        results.append({
            'text':       text,
            'sentiment':  s,
            'confidence': round(pred['confidence'], 4),
        })
        counts[s] = counts.get(s, 0) + 1

    total = len(results)
    return jsonify({
        'results': results,
        'stats': {
            **counts,
            'total': total,
            'avg_confidence': round(
                sum(r['confidence'] for r in results) / total, 4
            ) if total else 0.0,
        },
    })


@app.route('/batch/export/csv', methods=['POST'])
def export_batch_csv():
    data    = request.get_json(silent=True) or {}
    results = data.get('results', [])

    output = io.StringIO()
    writer = csv.DictWriter(output, fieldnames=['#', 'text', 'sentiment', 'confidence'])
    writer.writeheader()
    for i, row in enumerate(results, 1):
        writer.writerow({
            '#':          i,
            'text':       row.get('text', ''),
            'sentiment':  row.get('sentiment', ''),
            'confidence': f"{row.get('confidence', 0) * 100:.1f}%",
        })

    return Response(
        output.getvalue(),
        mimetype='text/csv',
        headers={'Content-Disposition': 'attachment; filename="batch_sentiment.csv"'},
    )


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=False)
