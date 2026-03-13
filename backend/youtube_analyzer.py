"""
youtube_analyzer.py — fetch YouTube comments and video metadata
without requiring a Google API key.

Dependencies:
    pip install youtube-comment-downloader
"""

import re
import json
import urllib.request

try:
    from youtube_comment_downloader import YoutubeCommentDownloader, SORT_BY_POPULAR
    _YCD_AVAILABLE = True
except ImportError:
    _YCD_AVAILABLE = False

# Handles: /watch?v=, /embed/, /shorts/, youtu.be/
_VIDEO_ID_RE = re.compile(
    r'(?:youtube\.com/(?:watch\?(?:.*&)?v=|embed/|shorts/)|youtu\.be/)([A-Za-z0-9_-]{11})'
)


def extract_video_id(url: str) -> str | None:
    """Extract the 11-character video ID from any YouTube URL format."""
    match = _VIDEO_ID_RE.search(url)
    return match.group(1) if match else None


def fetch_video_metadata(video_id: str) -> dict:
    """
    Retrieve video title, channel name, and thumbnail URL via YouTube oEmbed.
    No API key required — falls back gracefully on network errors.
    """
    oembed_url = (
        f'https://www.youtube.com/oembed'
        f'?url=https://www.youtube.com/watch?v={video_id}&format=json'
    )
    try:
        with urllib.request.urlopen(oembed_url, timeout=8) as resp:
            data = json.loads(resp.read())
        return {
            'title':     data.get('title', 'Unknown title'),
            'author':    data.get('author_name', 'Unknown channel'),
            'thumbnail': data.get(
                'thumbnail_url',
                f'https://img.youtube.com/vi/{video_id}/hqdefault.jpg'
            ),
        }
    except Exception:
        return {
            'title':     'Unknown title',
            'author':    'Unknown channel',
            'thumbnail': f'https://img.youtube.com/vi/{video_id}/hqdefault.jpg',
        }


def fetch_comments(url: str, max_comments: int = 200) -> tuple[list[str], str]:
    """
    Download up to `max_comments` top comments from a YouTube video URL.

    Returns:
        (list_of_comment_texts, video_id)

    Raises:
        ImportError  – youtube-comment-downloader not installed
        ValueError   – URL doesn't contain a valid video ID
        RuntimeError – download failed for any other reason
    """
    if not _YCD_AVAILABLE:
        raise ImportError(
            'youtube-comment-downloader is not installed. '
            'Run: pip install youtube-comment-downloader'
        )

    video_id = extract_video_id(url)
    if not video_id:
        raise ValueError(
            'Could not find a valid YouTube video ID in the URL. '
            'Supported formats: youtube.com/watch?v=..., youtu.be/..., '
            'youtube.com/shorts/...'
        )

    try:
        downloader = YoutubeCommentDownloader()
        comments: list[str] = []

        for item in downloader.get_comments_from_url(
            f'https://www.youtube.com/watch?v={video_id}',
            sort_by=SORT_BY_POPULAR,
        ):
            text = item.get('text', '').strip()
            if text and len(text) >= 5:
                comments.append(text)
            if len(comments) >= max_comments:
                break

        return comments, video_id

    except Exception as exc:
        raise RuntimeError(f'Failed to fetch comments: {exc}') from exc
