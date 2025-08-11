/**
 * MAGICAL MUSIC PLAYER - JAVASCRIPT
 * ================================
 */

class MagicalMusicPlayer {
    constructor() {
        this.isPlaying = false;
        this.currentSong = -1;
        this.songs = [];
        this.audio = document.getElementById('audioPlayer');
        this.isDragging = false;
        this.volume = 1.0;
        this.shuffle = false;
        this.repeat = false;
        
        // DOM Elements
        this.elements = {
            playBtn: document.getElementById('playBtn'),
            prevBtn: document.getElementById('prevBtn'),
            nextBtn: document.getElementById('nextBtn'),
            progressBar: document.getElementById('progressBar'),
            progressFill: document.getElementById('progressFill'),
            currentTime: document.getElementById('currentTime'),
            totalTime: document.getElementById('totalTime'),
            currentTitle: document.getElementById('currentTitle'),
            currentArtist: document.getElementById('currentArtist'),
            songList: document.getElementById('songList'),
            uploadBtn: document.getElementById('uploadBtn'),
            refreshBtn: document.getElementById('refreshBtn'),
            fileInput: document.getElementById('fileInput')
        };
        
        this.init();
    }

    /**
     * Initialize the player
     */
    init() {
        this.createStars();
        this.setupEventListeners();
        this.loadPlaylist();
        this.setupKeyboardShortcuts();
        this.setupAudioVisualization();
    }

    /**
     * Setup all event listeners
     */
    setupEventListeners() {
        // File upload events
        this.elements.uploadBtn.addEventListener('click', () => {
            this.elements.fileInput.click();
        });

        this.elements.fileInput.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                this.uploadFiles(e.target.files);
                e.target.value = ''; // Reset file input
            }
        });

        // Refresh playlist
        this.elements.refreshBtn.addEventListener('click', () => {
            this.loadPlaylist();
            this.showNotification('Playlist refreshed! 🔄');
        });

        // Audio events
        this.audio.addEventListener('loadedmetadata', () => {
            this.updateDisplay();
        });

        this.audio.addEventListener('timeupdate', () => {
            if (!this.isDragging) {
                this.updateProgress();
            }
        });

        this.audio.addEventListener('ended', () => {
            this.nextSong();
        });

        this.audio.addEventListener('error', (e) => {
            this.showNotification('Error playing audio file');
            console.error('Audio error:', e);
            this.nextSong();
        });

        this.audio.addEventListener('loadstart', () => {
            this.showLoadingState(true);
        });

        this.audio.addEventListener('canplay', () => {
            this.showLoadingState(false);
        });

        // Control events
        this.elements.playBtn.addEventListener('click', () => {
            this.togglePlay();
        });

        this.elements.prevBtn.addEventListener('click', () => {
            this.previousSong();
        });

        this.elements.nextBtn.addEventListener('click', () => {
            this.nextSong();
        });

        // Progress bar events
        this.elements.progressBar.addEventListener('mousedown', (e) => {
            this.isDragging = true;
            this.seekTo(e);
        });

        document.addEventListener('mousemove', (e) => {
            if (this.isDragging) {
                this.seekTo(e);
            }
        });

        document.addEventListener('mouseup', () => {
            this.isDragging = false;
        });

        this.elements.progressBar.addEventListener('click', (e) => {
            if (!this.isDragging) {
                this.seekTo(e);
            }
        });

        // Volume control with mouse wheel
        this.elements.playBtn.addEventListener('wheel', (e) => {
            e.preventDefault();
            const delta = e.deltaY > 0 ? -0.1 : 0.1;
            this.setVolume(this.volume + delta);
        });
    }

    /**
     * Setup keyboard shortcuts
     */
    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Prevent shortcuts when typing in input fields
            if (e.target.tagName === 'INPUT') return;

            switch(e.code) {
                case 'Space':
                    e.preventDefault();
                    this.togglePlay();
                    break;
                case 'ArrowLeft':
                    e.preventDefault();
                    this.previousSong();
                    break;
                case 'ArrowRight':
                    e.preventDefault();
                    this.nextSong();
                    break;
                case 'ArrowUp':
                    e.preventDefault();
                    this.setVolume(this.volume + 0.1);
                    break;
                case 'ArrowDown':
                    e.preventDefault();
                    this.setVolume(this.volume - 0.1);
                    break;
            }
        });
    }

    /**
     * Setup audio visualization
     */
    setupAudioVisualization() {
        const musicIcon = document.querySelector('.music-icon');
        
        this.audio.addEventListener('play', () => {
            musicIcon.style.animationPlayState = 'running';
        });
        
        this.audio.addEventListener('pause', () => {
            musicIcon.style.animationPlayState = 'paused';
        });
    }

    /**
     * Upload files to server
     */
    async uploadFiles(files) {
        const formData = new FormData();
        
        // Validate files
        let validFiles = 0;
        for (let file of files) {
            const allowedTypes = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4', 'audio/flac', 'audio/aac'];
            if (allowedTypes.some(type => file.type.startsWith('audio/')) || 
                file.name.match(/\.(mp3|wav|ogg|m4a|flac|aac|wma)$/i)) {
                formData.append('files', file);
                validFiles++;
            }
        }

        if (validFiles === 0) {
            this.showNotification('No valid audio files selected');
            return;
        }

        try {
            this.showNotification(`Uploading ${validFiles} files...`);
            this.showLoadingState(true);
            
            const response = await fetch('/upload', {
                method: 'POST',
                body: formData
            });

            const result = await response.json();
            
            if (result.success) {
                this.showNotification(result.message);
                if (result.errors && result.errors.length > 0) {
                    console.warn('Upload errors:', result.errors);
                }
                await this.loadPlaylist();
            } else {
                this.showNotification('Upload failed: ' + (result.error || 'Unknown error'));
            }
        } catch (error) {
            this.showNotification('Upload error: ' + error.message);
            console.error('Upload error:', error);
        } finally {
            this.showLoadingState(false);
        }
    }

    /**
     * Load playlist from server
     */
    async loadPlaylist() {
        try {
            const response = await fetch('/playlist');
            const result = await response.json();
            
            if (result.success) {
                this.songs = result.songs || [];
                this.renderPlaylist();
            } else {
                this.showNotification('Failed to load playlist: ' + (result.error || 'Unknown error'));
                this.songs = [];
                this.renderPlaylist();
            }
        } catch (error) {
            this.showNotification('Network error loading playlist');
            console.error('Playlist load error:', error);
        }
    }

    /**
     * Render the playlist in the UI
     */
    renderPlaylist() {
        const songList = this.elements.songList;
        
        if (this.songs.length === 0) {
            songList.innerHTML = `
                <div class="loading">
                    <p>No songs found. Upload some music! 🎵</p>
                    <p style="font-size: 12px; opacity: 0.7; margin-top: 10px;">
                        Supported formats: MP3, WAV, OGG, M4A, FLAC, AAC
                    </p>
                </div>
            `;
            return;
        }

        songList.innerHTML = '';
        
        this.songs.forEach((song, index) => {
            const songItem = document.createElement('div');
            songItem.className = 'song-item';
            songItem.innerHTML = `
                <div class="song-info">
                    <div class="song-icon">♪</div>
                    <div class="song-details">
                        <h3 title="${song.title}">${song.title}</h3>
                        <p title="${song.artist}">${song.artist}</p>
                    </div>
                </div>
                <div class="song-actions">
                    <button class="song-action" title="Delete song" onclick="player.deleteSong('${song.filename}', ${index})">🗑</button>
                </div>
            `;

            songItem.addEventListener('click', (e) => {
                if (!e.target.classList.contains('song-action')) {
                    this.selectSong(index);
                }
            });

            songList.appendChild(songItem);
        });
    }

    /**
     * Select and load a song
     */
    selectSong(index) {
        if (index < 0 || index >= this.songs.length) return;

        // Update UI
        document.querySelectorAll('.song-item').forEach((item, i) => {
            item.classList.toggle('active', i === index);
        });

        // Load song
        this.currentSong = index;
        const song = this.songs[index];
        
        // Update display immediately
        this.elements.currentTitle.textContent = song.title;
        this.elements.currentArtist.textContent = song.artist;
        
        // Reset progress
        this.elements.progressFill.style.width = '0%';
        this.elements.currentTime.textContent = '0:00';
        this.elements.totalTime.textContent = this.formatTime(song.duration);

        // Load audio
        this.audio.src = song.url;
        this.audio.load();

        if (this.isPlaying) {
            this.audio.play().catch(e => {
                console.error('Error playing audio:', e);
                this.showNotification('Error playing this song');
            });
        }
    }

    /**
     * Toggle play/pause
     */
    async togglePlay() {
        if (this.currentSong === -1) {
            if (this.songs.length > 0) {
                this.selectSong(0);
            } else {
                this.showNotification('No songs available. Upload some music first!');
                return;
            }
        }

        try {
            if (this.isPlaying) {
                this.audio.pause();
                this.isPlaying = false;
                this.elements.playBtn.textContent = '▶';
            } else {
                await this.audio.play();
                this.isPlaying = true;
                this.elements.playBtn.textContent = '⏸';
            }
        } catch (error) {
            console.error('Play/pause error:', error);
            this.showNotification('Error controlling playback');
            this.isPlaying = false;
            this.elements.playBtn.textContent = '▶';
        }
    }

    /**
     * Play next song
     */
    nextSong() {
        if (this.songs.length === 0) return;
        
        let nextIndex;
        if (this.shuffle) {
            nextIndex = Math.floor(Math.random() * this.songs.length);
        } else {
            nextIndex = (this.currentSong + 1) % this.songs.length;
        }
        this.selectSong(nextIndex);
    }

    /**
     * Play previous song
     */
    previousSong() {
        if (this.songs.length === 0) return;
        
        let prevIndex;
        if (this.shuffle) {
            prevIndex = Math.floor(Math.random() * this.songs.length);
        } else {
            prevIndex = this.currentSong === 0 ? this.songs.length - 1 : this.currentSong - 1;
        }
        this.selectSong(prevIndex);
    }

    /**
     * Seek to specific position
     */
    seekTo(e) {
        if (!this.audio.duration) return;

        const rect = this.elements.progressBar.getBoundingClientRect();
        const clickX = e.clientX - rect.left;
        const width = rect.width;
        const newTime = Math.max(0, Math.min(this.audio.duration, (clickX / width) * this.audio.duration));

        this.audio.currentTime = newTime;
        this.updateProgress();
    }

    /**
     * Set volume level
     */
    setVolume(level) {
        this.volume = Math.max(0, Math.min(1, level));
        this.audio.volume = this.volume;
        this.showNotification(`Volume: ${Math.round(this.volume * 100)}%`);
    }

    /**
     * Update progress bar and time display
     */
    updateProgress() {
        if (this.audio.duration) {
            const progress = (this.audio.currentTime / this.audio.duration) * 100;
            this.elements.progressFill.style.width = progress + '%';
            this.elements.currentTime.textContent = this.formatTime(this.audio.currentTime);
            this.elements.totalTime.textContent = this.formatTime(this.audio.duration);
        }
    }

    /**
     * Update display with current song info
     */
    updateDisplay() {
        if (this.audio.duration && this.currentSong >= 0) {
            this.elements.totalTime.textContent = this.formatTime(this.audio.duration);
        }
    }

    /**
     * Format seconds to MM:SS
     */
    formatTime(seconds) {
        if (isNaN(seconds) || seconds < 0) return '0:00';
        const minutes = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${minutes}:${secs.toString().padStart(2, '0')}`;
    }

    /**
     * Delete a song from the server
     */
    async deleteSong(filename, index) {
        if (!confirm('Are you sure you want to delete this song?')) {
            return;
        }

        try {
            const response = await fetch(`/delete/${encodeURIComponent(filename)}`, {
                method: 'DELETE'
            });

            const result = await response.json();
            
            if (result.success) {
                this.showNotification('Song deleted successfully');
                
                // Reset player if current song was deleted
                if (index === this.currentSong) {
                    this.currentSong = -1;
                    this.isPlaying = false;
                    this.audio.src = '';
                    this.audio.pause();
                    this.elements.playBtn.textContent = '▶';
                    this.elements.currentTitle.textContent = 'Select a song';
                    this.elements.currentArtist.textContent = 'Upload your music files';
                    this.elements.progressFill.style.width = '0%';
                    this.elements.currentTime.textContent = '0:00';
                    this.elements.totalTime.textContent = '0:00';
                } else if (index < this.currentSong) {
                    // Adjust current song index if a previous song was deleted
                    this.currentSong--;
                }
                
                await this.loadPlaylist();
            } else {
                this.showNotification('Failed to delete song: ' + (result.error || 'Unknown error'));
            }
        } catch (error) {
            this.showNotification('Error deleting song');
            console.error('Delete error:', error);
        }
    }

    /**
     * Show loading state
     */
    showLoadingState(loading) {
        const musicIcon = document.querySelector('.music-icon');
        if (loading) {
            musicIcon.style.opacity = '0.5';
            musicIcon.innerHTML = '<div class="loading-spinner"></div>';
        } else {
            musicIcon.style.opacity = '1';
            musicIcon.innerHTML = '';
        }
    }

    /**
     * Show notification to user
     */
    showNotification(message) {
        // Remove existing notifications
        document.querySelectorAll('.notification').forEach(n => n.remove());
        
        const notification = document.createElement('div');
        notification.className = 'notification';
        notification.textContent = message;
        document.body.appendChild(notification);

        // Auto remove after 3 seconds
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 3000);
    }

    /**
     * Create animated star field
     */
    createStars() {
        const starsContainer = document.getElementById('stars');
        const numStars = 60;

        // Clear existing stars
        starsContainer.innerHTML = '';

        for (let i = 0; i < numStars; i++) {
            const star = document.createElement('div');
            star.className = 'star';

            // Random properties
            const size = Math.random() * 4 + 1;
            const colors = [
                '#ff6b6b', '#4ecdc4', '#45b7d1', '#f9ca24', 
                '#f0932b', '#eb4d4b', '#6c5ce7', '#a29bfe',
                '#fd79a8', '#fdcb6e', '#55a3ff', '#26de81'
            ];
            const color = colors[Math.floor(Math.random() * colors.length)];

            star.style.cssText = `
                width: ${size}px;
                height: ${size}px;
                left: ${Math.random() * 100}%;
                top: ${Math.random() * 100}%;
                background-color: ${color};
                box-shadow: 0 0 ${size * 3}px ${color};
                animation-delay: ${Math.random() * 3}s;
                animation-duration: ${2 + Math.random() * 2}s;
            `;

            starsContainer.appendChild(star);
        }
    }

    /**
     * Search songs (for future implementation)
     */
    async searchSongs(query) {
        if (!query.trim()) {
            this.loadPlaylist();
            return;
        }

        try {
            const response = await fetch(`/search?q=${encodeURIComponent(query)}`);
            const result = await response.json();
            
            if (result.success) {
                this.songs = result.songs;
                this.renderPlaylist();
                this.showNotification(`Found ${result.songs.length} songs`);
            }
        } catch (error) {
            console.error('Search error:', error);
            this.showNotification('Search failed');
        }
    }

    /**
     * Get library statistics (for future implementation)
     */
    async getStats() {
        try {
            const response = await fetch('/stats');
            const stats = await response.json();
            return stats;
        } catch (error) {
            console.error('Stats error:', error);
            return null;
        }
    }
}

// Global player instance
let player;

// Initialize player when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    player = new MagicalMusicPlayer();
    
    // Add some visual enhancements
    addVisualEnhancements();
});

/**
 * Add additional visual enhancements
 */
function addVisualEnhancements() {
    // Add hover effects to control buttons
    document.querySelectorAll('.control-btn').forEach(btn => {
        btn.addEventListener('mouseenter', () => {
            btn.style.transform = 'translateY(-3px) scale(1.05)';
        });
        
        btn.addEventListener('mouseleave', () => {
            btn.style.transform = 'translateY(0) scale(1)';
        });
    });

    // Add drag and drop functionality
    const playerContainer = document.querySelector('.player-container');
    
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        playerContainer.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        playerContainer.addEventListener(eventName, highlight, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        playerContainer.addEventListener(eventName, unhighlight, false);
    });

    function highlight(e) {
        playerContainer.classList.add('drag-over');
        playerContainer.style.borderColor = '#8b5cf6';
        playerContainer.style.backgroundColor = 'rgba(139, 92, 246, 0.1)';
    }

    function unhighlight(e) {
        playerContainer.classList.remove('drag-over');
        playerContainer.style.borderColor = 'rgba(138, 43, 226, 0.3)';
        playerContainer.style.backgroundColor = 'rgba(30, 20, 60, 0.95)';
    }

    playerContainer.addEventListener('drop', handleDrop, false);

    function handleDrop(e) {
        const dt = e.dataTransfer;
        const files = dt.files;
        
        if (files.length > 0) {
            player.uploadFiles(files);
            player.showNotification(`Dropped ${files.length} files for upload`);
        }
    }

    // Add CSS for drag over state
    const style = document.createElement('style');
    style.textContent = `
        .drag-over {
            transition: all 0.3s ease !important;
        }
        
        .loading-spinner {
            width: 30px;
            height: 30px;
            border: 3px solid rgba(255, 255, 255, 0.3);
            border-radius: 50%;
            border-top-color: #fff;
            animation: spin 1s ease-in-out infinite;
        }
        
        @keyframes spin {
            to { transform: rotate(360deg); }
        }
    `;
    document.head.appendChild(style);
}