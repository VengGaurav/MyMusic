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

app = Flask(__name__)
app.config['SECRET_KEY'] = 'magical-music-player-secret-key-2024'
app.config['UPLOAD_FOLDER'] = 'static/uploads'
app.config['MAX_CONTENT_LENGTH'] = 32 * 1024 * 1024  # 32MB max file size

# Create necessary directories
directories = [
    'static/uploads',
    'static/css', 
    'static/js',
    'templates'
]

for directory in directories:
    os.makedirs(directory, exist_ok=True)

# Allowed audio file extensions
ALLOWED_EXTENSIONS = {'mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac', 'wma'}

def allowed_file(filename):
    """Check if file extension is allowed"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS

def get_audio_metadata(filepath):
    """Extract metadata from audio files with enhanced error handling"""
    try:
        file_ext = filepath.lower().split('.')[-1]
        audio = None
        
        if file_ext == 'mp3':
            audio = MP3(filepath)
            title = str(audio.get('TIT2', ['Unknown'])[0]) if audio.get('TIT2') else 'Unknown'
            artist = str(audio.get('TPE1', ['Unknown'])[0]) if audio.get('TPE1') else 'Unknown'
        elif file_ext == 'm4a':
            audio = MP4(filepath)
            title = audio.get('\xa9nam', ['Unknown'])[0] if audio.get('\xa9nam') else 'Unknown'
            artist = audio.get('\xa9ART', ['Unknown'])[0] if audio.get('\xa9ART') else 'Unknown'
        elif file_ext == 'flac':
            audio = FLAC(filepath)
            title = audio.get('TITLE', ['Unknown'])[0] if audio.get('TITLE') else 'Unknown'
            artist = audio.get('ARTIST', ['Unknown'])[0] if audio.get('ARTIST') else 'Unknown'
        elif file_ext == 'ogg':
            audio = OggVorbis(filepath)
            title = audio.get('TITLE', ['Unknown'])[0] if audio.get('TITLE') else 'Unknown'
            artist = audio.get('ARTIST', ['Unknown'])[0] if audio.get('ARTIST') else 'Unknown'
        else:
            return None
            
        duration = getattr(audio, 'length', 0)
        
        return {
            'title': str(title).strip() if title != 'Unknown' else os.path.splitext(os.path.basename(filepath))[0],
            'artist': str(artist).strip() if artist != 'Unknown' else 'Unknown Artist',
            'duration': int(duration) if duration else 0
        }
    except Exception as e:
        print(f"Error reading metadata from {filepath}: {e}")
        # Return basic info based on filename
        basename = os.path.splitext(os.path.basename(filepath))[0]
        return {
            'title': basename,
            'artist': 'Unknown Artist',
            'duration': 0
        }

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
    """Handle file uploads with enhanced error handling"""
    if 'files' not in request.files:
        return jsonify({'error': 'No files provided'}), 400
    
    files = request.files.getlist('files')
    uploaded_songs = []
    errors = []
    
    for file in files:
        if not file or not file.filename:
            continue
            
        if not allowed_file(file.filename):
            errors.append(f"File type not supported: {file.filename}")
            continue
            
        try:
            # Generate unique filename
            file_ext = file.filename.rsplit('.', 1)[1].lower()
            unique_filename = f"{uuid.uuid4()}_{secure_filename(file.filename)}"
            filepath = os.path.join(app.config['UPLOAD_FOLDER'], unique_filename)
            
            # Save file
            file.save(filepath)
            
            # Extract metadata
            metadata = get_audio_metadata(filepath)
            file_info = get_file_info(filepath)
            
            if metadata:
                song_data = {
                    'id': str(uuid.uuid4()),
                    'filename': unique_filename,
                    'original_name': file.filename,
                    'title': metadata['title'],
                    'artist': metadata['artist'],
                    'duration': metadata['duration'],
                    'size': file_info['size'],
                    'url': f'/audio/{unique_filename}',
                    'uploaded': datetime.now().isoformat()
                }
                uploaded_songs.append(song_data)
            else:
                errors.append(f"Could not process: {file.filename}")
                # Clean up failed file
                if os.path.exists(filepath):
                    os.remove(filepath)
                    
        except Exception as e:
            errors.append(f"Error uploading {file.filename}: {str(e)}")
    
    response_data = {
        'success': len(uploaded_songs) > 0,
        'songs': uploaded_songs,
        'message': f'{len(uploaded_songs)} songs uploaded successfully!'
    }
    
    if errors:
        response_data['errors'] = errors
        response_data['message'] += f' {len(errors)} files had errors.'
    
    return jsonify(response_data)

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
    """Get all uploaded songs with enhanced metadata"""
    songs = []
    upload_dir = app.config['UPLOAD_FOLDER']
    
    try:
        if os.path.exists(upload_dir):
            for filename in sorted(os.listdir(upload_dir)):
                if allowed_file(filename):
                    filepath = os.path.join(upload_dir, filename)
                    metadata = get_audio_metadata(filepath)
                    file_info = get_file_info(filepath)
                    
                    if metadata:
                        song_data = {
                            'id': str(uuid.uuid4()),
                            'filename': filename,
                            'title': metadata['title'],
                            'artist': metadata['artist'],
                            'duration': metadata['duration'],
                            'size': file_info['size'],
                            'url': f'/audio/{filename}',
                            'created': file_info['created']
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
    """Search songs by title, artist, or filename"""
    query = request.args.get('q', '').lower().strip()
    if not query:
        return jsonify({'songs': []})
    
    songs = []
    upload_dir = app.config['UPLOAD_FOLDER']
    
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
                        
                        # Check if query matches title, artist, or filename
                        if (query in title or 
                            query in artist or 
                            query in filename_lower):
                            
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
    """Get library statistics"""
    try:
        upload_dir = app.config['UPLOAD_FOLDER']
        total_files = 0
        total_size = 0
        total_duration = 0
        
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
        
        return jsonify({
            'total_files': total_files,
            'total_size': total_size,
            'total_duration': total_duration,
            'total_size_mb': round(total_size / (1024 * 1024), 2),
            'total_duration_hours': round(total_duration / 3600, 2)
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
    print("=" * 50)
    print("🌐 Server running at: http://127.0.0.1:5000")
    print("🚀 Press Ctrl+C to stop the server")
    print("=" * 50)
    
    app.run(debug=True, host='0.0.0.0', port=5000)