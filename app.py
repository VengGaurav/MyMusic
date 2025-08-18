from flask import Flask, render_template, request, jsonify, send_from_directory
import os
import json
import uuid
from werkzeug.utils import secure_filename
import mutagen
from mutagen.mp3 import MP3
from mutagen.mp4 import MP4
from mutagen.flac import FLAC
from mutagen.oggvorbis import OggVorbis
import mimetypes
from datetime import datetime
import numpy as np
from collections import defaultdict
import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import pickle

app = Flask(__name__)
app.config['SECRET_KEY'] = 'magical-music-player-secret-key-2024'
app.config['UPLOAD_FOLDER'] = 'static/uploads'
app.config['MAX_CONTENT_LENGTH'] = 32 * 1024 * 1024  # 32MB max file size

# AI Features Configuration
app.config['AI_FEATURES'] = {
    'recommendations': True,
    'mood_detection': True,
    'smart_playlists': True,
    'audio_analysis': True
}

# Create necessary directories
directories = [
    'static/uploads',
    'static/css', 
    'static/js',
    'templates',
    'ai_data'
]

for directory in directories:
    os.makedirs(directory, exist_ok=True)

# Allowed audio file extensions
ALLOWED_EXTENSIONS = {'mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac', 'wma'}

# AI Data Storage
AI_DATA_FILE = 'ai_data/music_ai_data.pkl'

def allowed_file(filename):
    """Check if file extension is allowed"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def load_ai_data():
    """Load AI data from file"""
    try:
        if os.path.exists(AI_DATA_FILE):
            with open(AI_DATA_FILE, 'rb') as f:
                return pickle.load(f)
    except:
        pass
    return {
        'user_preferences': {},
        'play_history': [],
        'song_features': {},
        'mood_patterns': {},
        'recommendation_model': None
    }

def save_ai_data(data):
    """Save AI data to file"""
    try:
        with open(AI_DATA_FILE, 'wb') as f:
            pickle.dump(data, f)
    except Exception as e:
        print(f"Error saving AI data: {e}")

def extract_song_features(song_data):
    """Extract features from song data for AI analysis"""
    features = {
        'title': song_data.get('title', '').lower(),
        'artist': song_data.get('artist', '').lower(),
        'duration': song_data.get('duration', 0),
        'size': song_data.get('size', 0),
        'upload_time': song_data.get('uploaded', ''),
        'filename': song_data.get('filename', '').lower()
    }
    
    # Extract genre-like patterns from title and artist
    genre_keywords = {
        'rock': ['rock', 'metal', 'punk', 'grunge'],
        'pop': ['pop', 'dance', 'electronic', 'edm'],
        'jazz': ['jazz', 'blues', 'soul'],
        'classical': ['classical', 'orchestra', 'symphony'],
        'hiphop': ['hip', 'hop', 'rap', 'trap'],
        'country': ['country', 'folk', 'bluegrass'],
        'indian': ['bollywood', 'marathi', 'hindi', 'punjabi', 'tamil', 'telugu']
    }
    
    text = f"{features['title']} {features['artist']}"
    detected_genres = []
    for genre, keywords in genre_keywords.items():
        if any(keyword in text for keyword in keywords):
            detected_genres.append(genre)
    
    features['detected_genres'] = detected_genres
    features['text_features'] = text
    return features

def analyze_mood_from_metadata(song_data):
    """Analyze mood based on song metadata"""
    title = song_data.get('title', '').lower()
    artist = song_data.get('artist', '').lower()
    duration = song_data.get('duration', 0)
    
    # Mood keywords
    mood_keywords = {
        'happy': ['happy', 'joy', 'cheer', 'smile', 'dance', 'party', 'celebrate'],
        'sad': ['sad', 'cry', 'tears', 'lonely', 'heartbreak', 'miss', 'pain'],
        'energetic': ['energy', 'power', 'strong', 'fire', 'burn', 'wild'],
        'calm': ['calm', 'peace', 'quiet', 'gentle', 'soft', 'smooth'],
        'romantic': ['love', 'romance', 'heart', 'kiss', 'sweet', 'beautiful'],
        'mysterious': ['mystery', 'dark', 'shadow', 'secret', 'hidden']
    }
    
    text = f"{title} {artist}"
    detected_moods = []
    
    for mood, keywords in mood_keywords.items():
        if any(keyword in text for keyword in keywords):
            detected_moods.append(mood)
    
    # Duration-based mood hints
    if duration > 300:  # Long songs (>5 min) might be calm/romantic
        if 'calm' not in detected_moods:
            detected_moods.append('calm')
    elif duration < 180:  # Short songs (<3 min) might be energetic
        if 'energetic' not in detected_moods:
            detected_moods.append('energetic')
    
    return detected_moods if detected_moods else ['neutral']

def get_smart_recommendations(current_song_id, ai_data, num_recommendations=5):
    """Get AI-powered song recommendations"""
    if not ai_data.get('song_features'):
        return []
    
    current_song = None
    for song_id, features in ai_data['song_features'].items():
        if song_id == current_song_id:
            current_song = features
            break
    
    if not current_song:
        return []
    
    # Calculate similarity scores
    similarities = []
    for song_id, features in ai_data['song_features'].items():
        if song_id == current_song_id:
            continue
        
        # Text similarity
        text_sim = 0
        if current_song['text_features'] and features['text_features']:
            try:
                vectorizer = TfidfVectorizer(max_features=100, stop_words='english')
                texts = [current_song['text_features'], features['text_features']]
                tfidf_matrix = vectorizer.fit_transform(texts)
                text_sim = cosine_similarity(tfidf_matrix[0:1], tfidf_matrix[1:2])[0][0]
            except:
                text_sim = 0
        
        # Genre similarity
        genre_sim = len(set(current_song['detected_genres']) & set(features['detected_genres'])) / max(len(set(current_song['detected_genres']) | set(features['detected_genres'])), 1)
        
        # Duration similarity (normalized)
        duration_diff = abs(current_song['duration'] - features['duration'])
        duration_sim = 1 / (1 + duration_diff / 60)  # Normalize by minutes
        
        # Combined similarity score
        total_sim = (text_sim * 0.4 + genre_sim * 0.4 + duration_sim * 0.2)
        similarities.append((song_id, total_sim))
    
    # Sort by similarity and return top recommendations
    similarities.sort(key=lambda x: x[1], reverse=True)
    return [song_id for song_id, _ in similarities[:num_recommendations]]

def generate_smart_playlist(mood=None, genre=None, duration_limit=None, ai_data=None):
    """Generate a smart playlist based on criteria"""
    if not ai_data or not ai_data.get('song_features'):
        return []
    
    candidates = []
    for song_id, features in ai_data['song_features'].items():
        score = 0
        
        # Mood matching
        if mood and mood in features.get('detected_moods', []):
            score += 2
        
        # Genre matching
        if genre and genre in features.get('detected_genres', []):
            score += 2
        
        # Duration filtering
        if duration_limit and features.get('duration', 0) <= duration_limit:
            score += 1
        
        if score > 0:
            candidates.append((song_id, score))
    
    # Sort by score and return playlist
    candidates.sort(key=lambda x: x[1], reverse=True)
    return [song_id for song_id, _ in candidates[:10]]

def update_user_preferences(song_id, action, ai_data):
    """Update user preferences based on actions"""
    if 'user_preferences' not in ai_data:
        ai_data['user_preferences'] = {}
    
    if song_id not in ai_data['user_preferences']:
        ai_data['user_preferences'][song_id] = {'plays': 0, 'likes': 0, 'skips': 0}
    
    if action == 'play':
        ai_data['user_preferences'][song_id]['plays'] += 1
    elif action == 'like':
        ai_data['user_preferences'][song_id]['likes'] += 1
    elif action == 'skip':
        ai_data['user_preferences'][song_id]['skips'] += 1
    
    # Add to play history
    if 'play_history' not in ai_data:
        ai_data['play_history'] = []
    
    ai_data['play_history'].append({
        'song_id': song_id,
        'action': action,
        'timestamp': datetime.now().isoformat()
    })
    
    # Keep only last 1000 entries
    if len(ai_data['play_history']) > 1000:
        ai_data['play_history'] = ai_data['play_history'][-1000:]
    
    save_ai_data(ai_data)

def get_audio_metadata(filepath):
    """Extract metadata from audio file including album artwork"""
    try:
        audio = mutagen.File(filepath)
        if audio is None:
            return None
            
        metadata = {
            'title': 'Unknown Title',
            'artist': 'Unknown Artist',
            'duration': 0,
            'album': 'Unknown Album',
            'album_art': None
        }
        
        # Extract basic metadata
        if hasattr(audio, 'tags'):
            if audio.tags:
                # MP3 tags
                if 'TIT2' in audio.tags:
                    metadata['title'] = str(audio.tags['TIT2'][0])
                if 'TPE1' in audio.tags:
                    metadata['artist'] = str(audio.tags['TPE1'][0])
                if 'TALB' in audio.tags:
                    metadata['album'] = str(audio.tags['TALB'][0])
                
                # Extract album artwork
                if 'APIC:' in audio.tags:
                    artwork = audio.tags['APIC:']
                    if artwork:
                        # Save artwork to static folder
                        artwork_filename = f"artwork_{os.path.splitext(os.path.basename(filepath))[0]}.jpg"
                        artwork_path = os.path.join(app.config['UPLOAD_FOLDER'], artwork_filename)
                        
                        try:
                            with open(artwork_path, 'wb') as f:
                                f.write(artwork.data)
                            metadata['album_art'] = f'/audio/{artwork_filename}'
                        except Exception as e:
                            print(f"Error saving artwork: {e}")
                
                # Try other artwork tags
                for key in audio.tags.keys():
                    if 'APIC' in key and not metadata['album_art']:
                        artwork = audio.tags[key]
                        if artwork:
                            artwork_filename = f"artwork_{os.path.splitext(os.path.basename(filepath))[0]}.jpg"
                            artwork_path = os.path.join(app.config['UPLOAD_FOLDER'], artwork_filename)
                            
                            try:
                                with open(artwork_path, 'wb') as f:
                                    f.write(artwork.data)
                                metadata['album_art'] = f'/audio/{artwork_filename}'
                                break
                            except Exception as e:
                                print(f"Error saving artwork: {e}")
        
        # Get duration
        if hasattr(audio, 'info'):
            metadata['duration'] = int(audio.info.length)
        
        # Fallback to filename if no title
        if metadata['title'] == 'Unknown Title':
            filename = os.path.splitext(os.path.basename(filepath))[0]
            metadata['title'] = filename.replace('_', ' ').replace('-', ' ')
        
        return metadata
        
    except Exception as e:
        print(f"Error extracting metadata from {filepath}: {e}")
        return None

def get_file_info(filepath):
    """Get file size and creation time"""
    try:
        stat = os.stat(filepath)
        return {
            'size': stat.st_size,
            'created': datetime.fromtimestamp(stat.st_ctime).isoformat(),
            'modified': datetime.fromtimestamp(stat.st_mtime).isoformat()
        }
    except:
        return {'size': 0, 'created': '', 'modified': ''}

@app.route('/')
def index():
    """Serve the main player interface"""
    return render_template('index.html')

@app.route('/upload', methods=['POST'])
def upload_files():
    """Upload audio files with AI analysis"""
    try:
        if 'files' not in request.files:
            return jsonify({'success': False, 'error': 'No files provided'}), 400
        
        files = request.files.getlist('files')
        if not files or files[0].filename == '':
            return jsonify({'success': False, 'error': 'No files selected'}), 400
        
        uploaded_files = []
        errors = []
        ai_data = load_ai_data()
        
        for file in files:
            if file and allowed_file(file.filename):
                try:
                    # Generate unique filename
                    filename = secure_filename(file.filename)
                    base_name, ext = os.path.splitext(filename)
                    unique_filename = f"{uuid.uuid4()}_{base_name}{ext}"
                    filepath = os.path.join(app.config['UPLOAD_FOLDER'], unique_filename)
                    # Save file
                    file.save(filepath)
                    # Extract metadata
                    metadata = get_audio_metadata(filepath)
                    if metadata:
                        # Generate song ID for AI tracking
                        song_id = str(uuid.uuid4())
                        # Extract AI features
                        song_data = {
                            'id': song_id,
                            'filename': unique_filename,
                            'title': metadata['title'],
                            'artist': metadata['artist'],
                            'duration': metadata['duration'],
                            'album': metadata.get('album', 'Unknown Album'),
                            'size': os.path.getsize(filepath),
                            'uploaded': datetime.now().isoformat()
                        }
                        # Extract and store AI features
                        features = extract_song_features(song_data)
                        ai_data['song_features'][song_id] = features
                        uploaded_files.append({
                            'filename': unique_filename,
                            'title': metadata['title'],
                            'artist': metadata['artist']
                        })
                        print(f"Uploaded and analyzed: {metadata['title']} by {metadata['artist']}")
                    else:
                        errors.append(f"Could not extract metadata for {file.filename}")
                except Exception as e:
                    errors.append(f"Error processing {file.filename}: {str(e)}")
            else:
                errors.append(f"Invalid file type: {file.filename}")
        # Save AI data after processing all files
        save_ai_data(ai_data)
        if uploaded_files:
            return jsonify({'success': True, 'message': f"Uploaded {len(uploaded_files)} files", 'errors': errors}), 200
        else:
            return jsonify({'success': False, 'error': 'No valid files uploaded', 'errors': errors}), 400
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/audio/<filename>')
def serve_audio(filename):
    """Serve audio files with proper headers"""
    try:
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], secure_filename(filename))
        if not os.path.exists(filepath):
            return jsonify({'error': 'File not found'}), 404
            
        # Set proper MIME type
        mimetype, _ = mimetypes.guess_type(filepath)
        if not mimetype or not mimetype.startswith('audio'):
            mimetype = 'audio/mpeg'  # Default fallback
            
        return send_from_directory(
            app.config['UPLOAD_FOLDER'], 
            filename, 
            mimetype=mimetype,
            as_attachment=False
        )
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/playlist')
def get_playlist():
    """Get all uploaded songs with enhanced metadata and AI insights"""
    songs = []
    upload_dir = app.config['UPLOAD_FOLDER']
    ai_data = load_ai_data()
    
    try:
        if os.path.exists(upload_dir):
            for filename in sorted(os.listdir(upload_dir)):
                if allowed_file(filename):
                    filepath = os.path.join(upload_dir, filename)
                    metadata = get_audio_metadata(filepath)
                    file_info = get_file_info(filepath)
                    
                    if metadata:
                        song_id = str(uuid.uuid4())
                        song_data = {
                            'id': song_id,
                            'filename': filename,
                            'title': metadata['title'],
                            'artist': metadata['artist'],
                            'duration': metadata['duration'],
                            'album': metadata.get('album', 'Unknown Album'),
                            'album_art': metadata.get('album_art'),
                            'size': file_info['size'],
                            'url': f'/audio/{filename}',
                            'created': file_info['created']
                        }
                        
                        # Add AI insights if available
                        if song_id in ai_data.get('song_features', {}):
                            features = ai_data['song_features'][song_id]
                            song_data['ai_insights'] = {
                                'detected_genres': features.get('detected_genres', []),
                                'detected_moods': features.get('detected_moods', [])
                            }
                        
                        songs.append(song_data)
        
        return jsonify({
            'success': True,
            'songs': songs,
            'total': len(songs)
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e),
            'songs': []
        }), 500

@app.route('/ai/recommendations/<song_id>')
def get_recommendations(song_id):
    """Get AI-powered song recommendations"""
    if not app.config['AI_FEATURES']['recommendations']:
        return jsonify({'recommendations': []})
    
    ai_data = load_ai_data()
    recommendations = get_smart_recommendations(song_id, ai_data)
    
    # Get full song data for recommendations
    recommended_songs = []
    upload_dir = app.config['UPLOAD_FOLDER']
    
    for rec_id in recommendations:
        # Find the song file
        for filename in os.listdir(upload_dir):
            if allowed_file(filename):
                filepath = os.path.join(upload_dir, filename)
                metadata = get_audio_metadata(filepath)
                if metadata:
                    song_data = {
                        'id': rec_id,
                        'filename': filename,
                        'title': metadata['title'],
                        'artist': metadata['artist'],
                        'duration': metadata['duration'],
                        'url': f'/audio/{filename}'
                    }
                    recommended_songs.append(song_data)
                    break
    
    return jsonify({
        'success': True,
        'recommendations': recommended_songs
    })

@app.route('/ai/smart-playlist')
def create_smart_playlist():
    """Create a smart playlist based on criteria"""
    if not app.config['AI_FEATURES']['smart_playlists']:
        return jsonify({'playlist': []})
    
    mood = request.args.get('mood')
    genre = request.args.get('genre')
    duration_limit = request.args.get('duration_limit', type=int)
    
    ai_data = load_ai_data()
    playlist_song_ids = generate_smart_playlist(mood, genre, duration_limit, ai_data)
    
    # Get full song data for playlist
    playlist_songs = []
    upload_dir = app.config['UPLOAD_FOLDER']
    
    for song_id in playlist_song_ids:
        for filename in os.listdir(upload_dir):
            if allowed_file(filename):
                filepath = os.path.join(upload_dir, filename)
                metadata = get_audio_metadata(filepath)
                if metadata:
                    song_data = {
                        'id': song_id,
                        'filename': filename,
                        'title': metadata['title'],
                        'artist': metadata['artist'],
                        'duration': metadata['duration'],
                        'url': f'/audio/{filename}'
                    }
                    playlist_songs.append(song_data)
                    break
    
    return jsonify({
        'success': True,
        'playlist': playlist_songs,
        'criteria': {
            'mood': mood,
            'genre': genre,
            'duration_limit': duration_limit
        }
    })

@app.route('/ai/personal-album')
def create_personal_album():
    """Create personal album based on user preferences"""
    if not app.config['AI_FEATURES']['smart_playlists']:
        return jsonify({'album': []})
    
    album_type = request.args.get('type', 'favorites')
    ai_data = load_ai_data()
    
    album_songs = []
    upload_dir = app.config['UPLOAD_FOLDER']
    description = ""
    
    if album_type == 'favorites':
        # Songs with most likes
        song_likes = [(song_id, pref.get('likes', 0)) for song_id, pref in ai_data.get('user_preferences', {}).items()]
        song_likes.sort(key=lambda x: x[1], reverse=True)
        album_song_ids = [song_id for song_id, likes in song_likes[:10] if likes > 0]
        description = "Your most liked songs"
        
    elif album_type == 'recent':
        # Recently played songs
        recent_plays = ai_data.get('play_history', [])[-20:]  # Last 20 plays
        album_song_ids = list(dict.fromkeys([play['song_id'] for play in recent_plays]))[:10]  # Remove duplicates
        description = "Songs you've played recently"
        
    elif album_type == 'most-played':
        # Most played songs
        song_plays = [(song_id, pref.get('plays', 0)) for song_id, pref in ai_data.get('user_preferences', {}).items()]
        song_plays.sort(key=lambda x: x[1], reverse=True)
        album_song_ids = [song_id for song_id, plays in song_plays[:10] if plays > 0]
        description = "Your most played songs"
        
    elif album_type == 'discovery':
        # AI discovery - songs with good play-to-skip ratio
        discovery_songs = []
        for song_id, pref in ai_data.get('user_preferences', {}).items():
            plays = pref.get('plays', 0)
            skips = pref.get('skips', 0)
            if plays > 0:
                ratio = plays / (plays + skips) if (plays + skips) > 0 else 0
                discovery_songs.append((song_id, ratio))
        discovery_songs.sort(key=lambda x: x[1], reverse=True)
        album_song_ids = [song_id for song_id, ratio in discovery_songs[:10]]
        description = "AI discovered songs you might like"
        
    else:
        return jsonify({'album': [], 'error': 'Invalid album type'})
    
    # Get full song data for album
    for song_id in album_song_ids:
        for filename in os.listdir(upload_dir):
            if allowed_file(filename):
                filepath = os.path.join(upload_dir, filename)
                metadata = get_audio_metadata(filepath)
                if metadata:
                    song_data = {
                        'id': song_id,
                        'filename': filename,
                        'title': metadata['title'],
                        'artist': metadata['artist'],
                        'duration': metadata['duration'],
                        'url': f'/audio/{filename}'
                    }
                    
                    # Add AI insights if available
                    if song_id in ai_data.get('song_features', {}):
                        features = ai_data['song_features'][song_id]
                        song_data['ai_insights'] = {
                            'detected_genres': features.get('detected_genres', []),
                            'detected_moods': features.get('detected_moods', [])
                        }
                    
                    album_songs.append(song_data)
                    break
    
    return jsonify({
        'success': True,
        'album': album_songs,
        'type': album_type,
        'description': description
    })

@app.route('/ai/insights')
def get_ai_insights():
    """Get AI insights about the music library"""
    try:
        print("AI Insights endpoint called")
        ai_data = load_ai_data()
        print(f"Loaded AI data: {ai_data}")
        
        insights = {
            'total_songs': len(ai_data.get('song_features', {})),
            'total_plays': sum(pref.get('plays', 0) for pref in ai_data.get('user_preferences', {}).values()),
            'total_likes': sum(pref.get('likes', 0) for pref in ai_data.get('user_preferences', {}).values()),
            'total_skips': sum(pref.get('skips', 0) for pref in ai_data.get('user_preferences', {}).values()),
            'favorite_genres': [],
            'favorite_moods': [],
            'most_played_songs': [],
            'recent_activity': []
        }
        
        # Analyze genres and moods
        genre_counts = defaultdict(int)
        mood_counts = defaultdict(int)
        
        for features in ai_data.get('song_features', {}).values():
            for genre in features.get('detected_genres', []):
                genre_counts[genre] += 1
            for mood in features.get('detected_moods', []):
                mood_counts[mood] += 1
        
        insights['favorite_genres'] = sorted(genre_counts.items(), key=lambda x: x[1], reverse=True)[:5]
        insights['favorite_moods'] = sorted(mood_counts.items(), key=lambda x: x[1], reverse=True)[:5]
        
        # Most played songs
        song_plays = [(song_id, pref.get('plays', 0)) for song_id, pref in ai_data.get('user_preferences', {}).items()]
        insights['most_played_songs'] = sorted(song_plays, key=lambda x: x[1], reverse=True)[:10]
        
        # Recent activity
        insights['recent_activity'] = ai_data.get('play_history', [])[-10:]
        
        print(f"Generated insights: {insights}")
        
        return jsonify({
            'success': True,
            'insights': insights
        })
    except Exception as e:
        print(f"Error in AI insights: {e}")
        return jsonify({
            'success': False,
            'error': str(e),
            'insights': {
                'total_songs': 0,
                'total_plays': 0,
                'total_likes': 0,
                'favorite_genres': [],
                'favorite_moods': [],
                'most_played_songs': [],
                'recent_activity': []
            }
        }), 500

@app.route('/ai/user-action', methods=['POST'])
def record_user_action():
    """Record user action for AI learning"""
    try:
        data = request.get_json()
        song_id = data.get('song_id')
        action = data.get('action')
        
        print(f"Recording user action: {action} for song {song_id}")
        
        if not song_id or not action:
            return jsonify({'success': False, 'error': 'Missing song_id or action'}), 400
        
        ai_data = load_ai_data()
        
        # Initialize user preferences if not exists
        if 'user_preferences' not in ai_data:
            ai_data['user_preferences'] = {}
        
        if song_id not in ai_data['user_preferences']:
            ai_data['user_preferences'][song_id] = {
                'plays': 0,
                'likes': 0,
                'skips': 0
            }
        
        # Update action count
        if action == 'play':
            ai_data['user_preferences'][song_id]['plays'] += 1
            
            # Add to play history
            if 'play_history' not in ai_data:
                ai_data['play_history'] = []
            
            ai_data['play_history'].append({
                'song_id': song_id,
                'timestamp': datetime.now().isoformat(),
                'action': 'play'
            })
            
            # Keep only last 100 plays
            ai_data['play_history'] = ai_data['play_history'][-100:]
            
        elif action == 'like':
            ai_data['user_preferences'][song_id]['likes'] += 1
        elif action == 'skip':
            ai_data['user_preferences'][song_id]['skips'] += 1
        
        # Save updated data
        save_ai_data(ai_data)
        
        print(f"Updated AI data: {ai_data['user_preferences'].get(song_id, {})}")
        
        return jsonify({
            'success': True,
            'message': f'Recorded {action} for song {song_id}'
        })
        
    except Exception as e:
        print(f"Error recording user action: {e}")
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/delete/<filename>', methods=['DELETE'])
def delete_song(filename):
    """Delete a song from the server"""
    try:
        safe_filename = secure_filename(filename)
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], safe_filename)
        
        if os.path.exists(filepath):
            os.remove(filepath)
            return jsonify({
                'success': True, 
                'message': 'Song deleted successfully'
            })
        else:
            return jsonify({'error': 'File not found'}), 404
            
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/search')
def search_songs():
    """Search songs by title, artist, or filename with AI-enhanced results"""
    query = request.args.get('q', '').lower().strip()
    if not query:
        return jsonify({'songs': []})
    
    songs = []
    upload_dir = app.config['UPLOAD_FOLDER']
    ai_data = load_ai_data()
    
    try:
        if os.path.exists(upload_dir):
            for filename in os.listdir(upload_dir):
                if allowed_file(filename):
                    filepath = os.path.join(upload_dir, filename)
                    metadata = get_audio_metadata(filepath)
                    
                    if metadata:
                        title = metadata['title'].lower()
                        artist = metadata['artist'].lower()
                        filename_lower = filename.lower()
                        
                        # Basic text search
                        basic_match = (query in title or 
                            query in artist or 
                                     query in filename_lower)
                        
                        # AI-enhanced search (search in genres and moods)
                        ai_match = False
                        if ai_data.get('song_features'):
                            for song_id, features in ai_data['song_features'].items():
                                if (query in ' '.join(features.get('detected_genres', [])).lower() or
                                    query in ' '.join(features.get('detected_moods', [])).lower()):
                                    ai_match = True
                                    break
                        
                        if basic_match or ai_match:
                            file_info = get_file_info(filepath)
                            song_data = {
                                'id': str(uuid.uuid4()),
                                'filename': filename,
                                'title': metadata['title'],
                                'artist': metadata['artist'],
                                'duration': metadata['duration'],
                                'size': file_info['size'],
                                'url': f'/audio/{filename}'
                            }
                            
                            # Add AI insights if available
                            if song_data['id'] in ai_data.get('song_features', {}):
                                features = ai_data['song_features'][song_data['id']]
                                song_data['ai_insights'] = {
                                    'detected_genres': features.get('detected_genres', []),
                                    'detected_moods': features.get('detected_moods', [])
                                }
                            
                            songs.append(song_data)
        
        return jsonify({
            'success': True,
            'songs': songs,
            'query': query,
            'total': len(songs)
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e),
            'songs': []
        }), 500

@app.route('/stats')
def get_stats():
    """Get library statistics with AI insights"""
    try:
        upload_dir = app.config['UPLOAD_FOLDER']
        total_files = 0
        total_size = 0
        total_duration = 0
        ai_data = load_ai_data()
        
        if os.path.exists(upload_dir):
            for filename in os.listdir(upload_dir):
                if allowed_file(filename):
                    filepath = os.path.join(upload_dir, filename)
                    file_info = get_file_info(filepath)
                    metadata = get_audio_metadata(filepath)
                    
                    total_files += 1
                    total_size += file_info['size']
                    if metadata:
                        total_duration += metadata['duration']
        
        # Add AI insights
        ai_insights = {
            'total_songs_analyzed': len(ai_data.get('song_features', {})),
            'total_plays': sum(pref.get('plays', 0) for pref in ai_data.get('user_preferences', {}).values()),
            'total_likes': sum(pref.get('likes', 0) for pref in ai_data.get('user_preferences', {}).values()),
            'total_skips': sum(pref.get('skips', 0) for pref in ai_data.get('user_preferences', {}).values()),
            'recent_activity_count': len(ai_data.get('play_history', []))
        }
        
        return jsonify({
            'total_files': total_files,
            'total_size': total_size,
            'total_duration': total_duration,
            'total_size_mb': round(total_size / (1024 * 1024), 2),
            'total_duration_hours': round(total_duration / 3600, 2),
            'ai_insights': ai_insights
        })
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.errorhandler(413)
def too_large(e):
    return jsonify({
        'error': 'File too large. Maximum size is 32MB per file'
    }), 413

@app.errorhandler(404)
def not_found(e):
    return jsonify({'error': 'Endpoint not found'}), 404

@app.errorhandler(500)
def server_error(e):
    return jsonify({'error': 'Internal server error'}), 500

if __name__ == '__main__':
    print("🎵 Magical Music Player Server Starting...")
    print("=" * 50)
    print(f"📁 Upload folder: {app.config['UPLOAD_FOLDER']}")
    print(f"📊 Max file size: {app.config['MAX_CONTENT_LENGTH'] // (1024*1024)}MB")
    print(f"🎼 Supported formats: {', '.join(ALLOWED_EXTENSIONS)}")
    print("🤖 AI Features:")
    for feature, enabled in app.config['AI_FEATURES'].items():
        status = "✅ Enabled" if enabled else "❌ Disabled"
        print(f"   - {feature.replace('_', ' ').title()}: {status}")
    print("=" * 50)
    print("🌐 Server running at: http://127.0.0.1:5000")
    print("🚀 Press Ctrl+C to stop the server")
    print("=" * 50)
    
    app.run(debug=True, host='0.0.0.0', port=5000)