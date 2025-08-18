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
        
        // Initialize elements
        this.elements = {
            fileInput: document.getElementById('fileInput'),
            uploadBtn: document.getElementById('uploadBtn'),
            refreshBtn: document.getElementById('refreshBtn'),
            aiInsightsBtn: document.getElementById('aiInsightsBtn'),
            songList: document.getElementById('songList'),
            songCount: document.getElementById('songCount'),
            songTitle: document.getElementById('songTitle'),
            songArtist: document.getElementById('songArtist'),
            songAlbum: document.getElementById('songAlbum'),
            albumIcon: document.getElementById('albumIcon'),
            albumArt: document.getElementById('albumArt'),
            playBtn: document.getElementById('playBtn'),
            prevBtn: document.getElementById('prevBtn'),
            nextBtn: document.getElementById('nextBtn'),
            progressBar: document.getElementById('progressBar'),
            progressFill: document.getElementById('progressFill'),
            currentTime: document.getElementById('currentTime'),
            totalTime: document.getElementById('totalTime'),
            volumeSlider: document.getElementById('volumeSlider'),
            volumeValue: document.getElementById('volumeValue'),
            searchInput: document.getElementById('searchInput'),
            dragIndicator: document.getElementById('dragIndicator')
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
        this.showWelcomeMessage();
    }

    /**
     * Show welcome message for new users
     */
    showWelcomeMessage() {
        // Check if this is the first visit
        const hasVisited = localStorage.getItem('magicalPlayerVisited');
        if (!hasVisited) {
            setTimeout(() => {
                this.showNotification('Welcome! Press Ctrl+H for keyboard shortcuts', 'info');
                localStorage.setItem('magicalPlayerVisited', 'true');
            }, 1000);
        }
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

        // AI Insights button
        if (this.elements.aiInsightsBtn) {
            this.elements.aiInsightsBtn.addEventListener('click', () => {
                this.getAIInsights();
            });
        } else {
            // Fallback: try to find the button again
            const aiBtn = document.getElementById('aiInsightsBtn');
            if (aiBtn) {
                this.elements.aiInsightsBtn = aiBtn;
                aiBtn.addEventListener('click', () => {
                    this.getAIInsights();
                });
            }
        }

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
                case 'KeyH':
                    if (e.ctrlKey || e.metaKey) {
                        e.preventDefault();
                        this.showKeyboardHelp();
                    }
                    break;
                case 'Escape':
                    this.hideKeyboardHelp();
                    break;
            }
        });
    }

    /**
     * Show keyboard shortcuts help
     */
    showKeyboardHelp() {
        const helpDialog = document.getElementById('keyboardHelp');
        if (helpDialog) {
            helpDialog.style.display = 'flex';
            helpDialog.focus();
        }
    }

    /**
     * Hide keyboard shortcuts help
     */
    hideKeyboardHelp() {
        const helpDialog = document.getElementById('keyboardHelp');
        if (helpDialog) {
            helpDialog.style.display = 'none';
        }
    }

    /**
     * Setup audio visualization
     */
    setupAudioVisualization() {
        // Audio visualization removed for stability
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
            this.showLoadingState(true);
            const response = await fetch('/playlist');
            const result = await response.json();
            
            if (result.success) {
                this.songs = result.songs || [];
                this.renderPlaylist();
                this.updatePlaylistStats();
            } else {
                this.showNotification('Failed to load playlist: ' + (result.error || 'Unknown error'));
                this.songs = [];
                this.renderPlaylist();
            }
        } catch (error) {
            this.showNotification('Network error loading playlist');
            console.error('Playlist load error:', error);
        } finally {
            this.showLoadingState(false);
        }
    }

    /**
     * Update playlist statistics
     */
    updatePlaylistStats() {
        const statsElement = document.getElementById('playlistStats');
        if (statsElement) {
            if (this.songs.length === 0) {
                statsElement.textContent = 'No songs in playlist';
            } else {
                const totalDuration = this.songs.reduce((sum, song) => sum + (song.duration || 0), 0);
                const hours = Math.floor(totalDuration / 3600);
                const minutes = Math.floor((totalDuration % 3600) / 60);
                
                let statsText = `${this.songs.length} song${this.songs.length !== 1 ? 's' : ''}`;
                if (totalDuration > 0) {
                    if (hours > 0) {
                        statsText += ` • ${hours}h ${minutes}m`;
                    } else {
                        statsText += ` • ${minutes}m`;
                    }
                }
                statsElement.textContent = statsText;
            }
        }
    }

    /**
     * Render the playlist
     */
    renderPlaylist() {
        if (!this.elements.songList) return;
        
        if (this.songs.length === 0) {
            this.elements.songList.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">🎵</div>
                    <h3>No songs yet</h3>
                    <p>Upload your music files to get started!</p>
                </div>
            `;
            return;
        }

        this.elements.songList.innerHTML = '';
        
        this.songs.forEach((song, index) => {
            const songItem = document.createElement('div');
            songItem.className = 'song-item';
            songItem.setAttribute('data-index', index);
            songItem.setAttribute('aria-selected', index === this.currentSong);
            songItem.setAttribute('tabindex', '0');
            
            // AI insights HTML
            let aiInsightsHTML = '';
            if (song.ai_insights) {
                const genres = song.ai_insights.detected_genres || [];
                const moods = song.ai_insights.detected_moods || [];
                
                aiInsightsHTML = `
                    <div class="ai-insights">
                        ${genres.map(genre => `<span class="ai-insight-tag genre">${genre}</span>`).join('')}
                        ${moods.map(mood => `<span class="ai-insight-tag mood">${mood}</span>`).join('')}
                    </div>
                `;
            }
            
            // Album artwork or default icon
            const albumArtHTML = song.album_art ? 
                `<img src="${song.album_art}" alt="Album Art" class="album-art" onerror="this.style.display='none'">` :
                `<div class="song-icon">♪</div>`;
            
            songItem.innerHTML = `
                <div class="song-info">
                    ${albumArtHTML}
                    <div class="song-details">
                        <h3 title="${song.title}">${song.title}</h3>
                        <p title="${song.artist}">${song.artist}</p>
                        ${aiInsightsHTML}
                    </div>
                    <div class="song-duration">${this.formatTime(song.duration)}</div>
                </div>
                <div class="song-actions">
                    <button class="song-action like-btn" title="Like song" aria-label="Like ${song.title}" onclick="player.likeSong('${song.id}', event)">
                        <span class="like-icon">❤️</span>
                    </button>
                    <button class="song-action" title="Delete song" aria-label="Delete ${song.title}" onclick="player.deleteSong('${song.filename}', ${index})">🗑</button>
                </div>
            `;

            songItem.addEventListener('click', () => this.selectSong(index));
            songItem.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    this.selectSong(index);
                }
            });

            this.elements.songList.appendChild(songItem);
        });
        
        // Update song count
        this.updateSongCount();
    }

    /**
     * Select a song
     */
    selectSong(index) {
        if (index < 0 || index >= this.songs.length) return;

        console.log('Selecting song:', index, this.songs[index]);

        this.currentSong = index;
        const song = this.songs[index];
        
        // Update player display
        this.updatePlayerDisplay();
        
        // Update song list selection
        this.updateSongSelection();
        
        // Record user action for AI (only if song has an ID)
        if (song.id) {
            this.recordUserAction(song.id, 'play');
        }
        
        // Get AI recommendations (only if song has an ID)
        if (song.id) {
            this.getRecommendations(song.id);
        }

        // Load audio
        this.loadAudio(song.url);
        
        // Update play button
        this.updatePlayButton();
        
        // Show notification
        this.showNotification(`Now playing: ${song.title}`, 'success');
    }

    /**
     * Like a song
     */
    async likeSong(songId, event) {
        event.stopPropagation();
        
        console.log('Liking song:', songId);
        
        try {
            // Record user action for AI
            await this.recordUserAction(songId, 'like');
            
            // Update UI
            const likeBtn = event.target.closest('.like-btn');
            const likeIcon = likeBtn.querySelector('.like-icon');
            
            if (likeIcon.textContent === '❤️') {
                likeIcon.textContent = '💔';
                likeBtn.style.color = '#f472b6';
                this.showNotification('Song liked! ❤️', 'success');
            } else {
                likeIcon.textContent = '❤️';
                likeBtn.style.color = '#f472b6';
                this.showNotification('Song unliked', 'info');
            }
        } catch (error) {
            console.error('Error liking song:', error);
            this.showNotification('Error updating like', 'error');
        }
    }

    /**
     * Record user action for AI learning
     */
    async recordUserAction(songId, action) {
        try {
            console.log('Recording user action:', { songId, action });
            
            const response = await fetch('/ai/user-action', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    song_id: songId,
                    action: action
                })
            });
            
            if (!response.ok) {
                console.warn('Failed to record user action:', response.status);
                return;
            }
            
            const result = await response.json();
            console.log('User action recorded:', result);
            
        } catch (error) {
            console.error('Error recording user action:', error);
        }
    }

    /**
     * Get AI recommendations for a song
     */
    async getRecommendations(songId) {
        try {
            const response = await fetch(`/ai/recommendations/${songId}`);
            const result = await response.json();
            
            if (result.success && result.recommendations.length > 0) {
                this.showRecommendations(result.recommendations);
            }
        } catch (error) {
            console.error('Error getting recommendations:', error);
        }
    }

    /**
     * Show AI recommendations
     */
    showRecommendations(recommendations) {
        // Remove existing recommendations
        const existingRecs = document.querySelector('.ai-recommendations');
        if (existingRecs) {
            existingRecs.remove();
        }

        const recommendationsDiv = document.createElement('div');
        recommendationsDiv.className = 'ai-recommendations';
        recommendationsDiv.innerHTML = `
            <div class="recommendations-header">
                <h4>🤖 AI Recommendations</h4>
                <button class="close-recommendations" onclick="this.parentElement.parentElement.remove()">×</button>
            </div>
            <div class="recommendations-list">
                ${recommendations.map(song => `
                    <div class="recommendation-item" onclick="player.playRecommendation('${song.id}')">
                        <div class="rec-song-info">
                            <div class="rec-song-icon">🎵</div>
                            <div class="rec-song-details">
                                <h5>${song.title}</h5>
                                <p>${song.artist}</p>
                            </div>
                        </div>
                        <div class="rec-play-btn">▶</div>
                    </div>
                `).join('')}
            </div>
        `;

        // Insert after the song list
        const songList = this.elements.songList;
        songList.parentNode.insertBefore(recommendationsDiv, songList.nextSibling);
    }

    /**
     * Play a recommended song
     */
    playRecommendation(songId) {
        // Find the song in our playlist
        const songIndex = this.songs.findIndex(song => song.id === songId);
        if (songIndex !== -1) {
            this.selectSong(songIndex);
            this.togglePlay();
        }
    }

    /**
     * Create smart playlist
     */
    async createSmartPlaylist(mood = null, genre = null, durationLimit = null) {
        try {
            console.log('Creating smart playlist:', { mood, genre, durationLimit });
            this.showNotification('Creating smart playlist... 🎯', 'info');
            
            const params = new URLSearchParams();
            if (mood) params.append('mood', mood);
            if (genre) params.append('genre', genre);
            if (durationLimit) params.append('duration_limit', durationLimit);

            const response = await fetch(`/ai/smart-playlist?${params}`);
            console.log('Smart playlist response:', response);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const result = await response.json();
            console.log('Smart playlist result:', result);
            
            if (result.success && result.playlist && result.playlist.length > 0) {
                this.showSmartPlaylist(result.playlist, result.criteria);
                this.showNotification(`Smart playlist created with ${result.playlist.length} songs! 🎵`, 'success');
            } else {
                this.showNotification('No songs found matching your criteria. Try different options!', 'info');
            }
        } catch (error) {
            console.error('Error creating smart playlist:', error);
            this.showNotification('Error creating smart playlist. Please try again.', 'error');
        }
    }

    /**
     * Show smart playlist
     */
    showSmartPlaylist(playlist, criteria) {
        // Remove existing smart playlist
        const existingPlaylist = document.querySelector('.smart-playlist');
        if (existingPlaylist) {
            existingPlaylist.remove();
        }

        const criteriaText = [];
        if (criteria.mood) criteriaText.push(`Mood: ${criteria.mood}`);
        if (criteria.genre) criteriaText.push(`Genre: ${criteria.genre}`);
        if (criteria.duration_limit) criteriaText.push(`Max Duration: ${Math.floor(criteria.duration_limit/60)}m`);

        const playlistDiv = document.createElement('div');
        playlistDiv.className = 'smart-playlist';
        playlistDiv.innerHTML = `
            <div class="playlist-header">
                <h4>🎯 Smart Playlist</h4>
                <p>${criteriaText.join(' • ')}</p>
                <button class="close-playlist" onclick="player.closePersonalAlbum()">×</button>
            </div>
            <div class="playlist-songs">
                ${playlist.map((song, index) => `
                    <div class="playlist-song-item" onclick="player.playPlaylistSong('${song.id}')">
                        <div class="playlist-song-info">
                            <span class="playlist-number">${index + 1}</span>
                            <div class="playlist-song-details">
                                <h5>${song.title}</h5>
                                <p>${song.artist}</p>
                            </div>
                        </div>
                        <div class="playlist-duration">${this.formatTime(song.duration)}</div>
                    </div>
                `).join('')}
            </div>
        `;

        // Insert after the song list
        const songList = this.elements.songList;
        songList.parentNode.insertBefore(playlistDiv, songList.nextSibling);
    }

    /**
     * Play a song from smart playlist
     */
    playPlaylistSong(songId) {
        const songIndex = this.songs.findIndex(song => song.id === songId);
        if (songIndex !== -1) {
            this.selectSong(songIndex);
            this.togglePlay();
        }
    }

    /**
     * Get AI insights
     */
    async getAIInsights() {
        try {
            console.log('Getting AI insights...');
            this.showNotification('Loading AI insights... 🤖', 'info');
            
            const response = await fetch('/ai/insights');
            console.log('AI insights response:', response);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const result = await response.json();
            console.log('AI insights result:', result);
            
            if (result.success && result.insights) {
                this.showAIInsights(result.insights);
                this.showNotification('AI insights loaded! 🎯', 'success');
            } else {
                console.log('No AI data available, showing empty insights');
                this.showEmptyAIInsights();
            }
        } catch (error) {
            console.error('Error getting AI insights:', error);
            this.showNotification('Error loading AI insights. Please try again.', 'error');
            // Show empty insights as fallback
            this.showEmptyAIInsights();
        }
    }

    /**
     * Show empty AI insights when no data is available
     */
    showEmptyAIInsights() {
        const emptyInsights = {
            total_songs: 0,
            total_plays: 0,
            total_likes: 0,
            favorite_genres: [],
            favorite_moods: [],
            most_played_songs: [],
            recent_activity: []
        };
        this.showAIInsights(emptyInsights);
        this.showNotification('No AI data yet. Play some songs to build insights! 🎵', 'info');
    }

    /**
     * Show AI insights (fully refined, robust, and visually appealing)
     */
    showAIInsights(insights) {
        // Defensive: ensure all expected arrays are arrays
        const safe = (arr) => Array.isArray(arr) ? arr : [];
        insights = insights || {};
        insights.favorite_genres = safe(insights.favorite_genres);
        insights.favorite_moods = safe(insights.favorite_moods);
        insights.most_played_songs = safe(insights.most_played_songs);
        insights.recent_activity = safe(insights.recent_activity);

        // Remove existing modal if present
        const existingModal = document.querySelector('.ai-insights-modal');
        if (existingModal) existingModal.remove();

        // Build modal HTML (modern, card-based, two-column)
        const insightsDiv = document.createElement('div');
        insightsDiv.className = 'ai-insights-modal fade-in';
        insightsDiv.tabIndex = -1; // Make focusable
        insightsDiv.innerHTML = `
            <div class="insights-content redesigned">
                <button class="close-insights big" aria-label="Close AI Insights">×</button>
                <div class="insights-header">
                    <h3>🤖 AI Insights</h3>
                </div>
                <div class="insights-body grid">
                    <div class="insight-card">
                        <h4>📊 Library Stats</h4>
                        <div class="insight-stats">
                            <div><span class="stat-label">Songs</span><span class="stat-value">${insights.total_songs || 0}</span></div>
                            <div><span class="stat-label">Plays</span><span class="stat-value">${insights.total_plays || 0}</span></div>
                            <div><span class="stat-label">Likes</span><span class="stat-value">${insights.total_likes || 0}</span></div>
                        </div>
                    </div>
                    <div class="insight-card">
                        <h4>🎵 Favorite Genres</h4>
                        <div class="insight-tags">
                            ${insights.favorite_genres.length > 0 ?
                                insights.favorite_genres.map(([genre, count]) =>
                                    `<span class="insight-tag">${genre} (${count})</span>`
                                ).join('') :
                                '<p class="no-data">No genre data yet</p>'
                            }
                        </div>
                    </div>
                    <div class="insight-card">
                        <h4>😊 Favorite Moods</h4>
                        <div class="insight-tags">
                            ${insights.favorite_moods.length > 0 ?
                                insights.favorite_moods.map(([mood, count]) =>
                                    `<span class="insight-tag">${mood} (${count})</span>`
                                ).join('') :
                                '<p class="no-data">No mood data yet</p>'
                            }
                        </div>
                    </div>
                    <div class="insight-card">
                        <h4>🔥 Most Played Songs</h4>
                        <div class="insight-songs-list">
                            ${insights.most_played_songs.length > 0 ?
                                insights.most_played_songs.map(song =>
                                    `<div class="insight-song-item" tabindex="0" role="button" aria-label="Play ${song.title} by ${song.artist}" data-song-id="${song.id}">
                                        <span class="play-icon">▶</span>
                                        <span class="song-title">${song.title}</span>
                                        <span class="song-artist">${song.artist}</span>
                                    </div>`
                                ).join('') :
                                '<p class="no-data">No play data yet</p>'
                            }
                        </div>
                    </div>
                    <div class="insight-card">
                        <h4>🕒 Recent Activity</h4>
                        <div class="insight-activity-list">
                            ${insights.recent_activity.length > 0 ?
                                insights.recent_activity.map(act =>
                                    `<div class="insight-activity-item">
                                        <span class="activity-action">${act.action || 'Played'}</span>
                                        <span class="activity-title">${act.title || ''}</span>
                                        <span class="activity-artist">${act.artist || ''}</span>
                                        <span class="activity-time">${act.time || ''}</span>
                                    </div>`
                                ).join('') :
                                '<p class="no-data">No recent activity yet</p>'
                            }
                        </div>
                    </div>
                    <div class="insight-card actions">
                        <h4>🎯 Smart Actions</h4>
                        <button class="smart-action-btn" type="button">Happy Songs</button>
                        <button class="smart-action-btn" type="button">Calm Songs</button>
                        <button class="smart-action-btn" type="button">Indian Music</button>
                        <button class="smart-action-btn" type="button">Short Energetic</button>
                    </div>
                    <div class="insight-card actions">
                        <h4>📁 Personal Albums</h4>
                        <button class="smart-action-btn" type="button">My Favorites</button>
                        <button class="smart-action-btn" type="button">Recently Played</button>
                        <button class="smart-action-btn" type="button">Most Played</button>
                        <button class="smart-action-btn" type="button">AI Discovery</button>
                    </div>
                </div>
            </div>
        `;
        document.body.appendChild(insightsDiv);

        // Attach close event to the close button
        const closeBtn = insightsDiv.querySelector('.close-insights');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                if (window.player && typeof player.closeAIInsights === 'function') {
                    player.closeAIInsights();
                } else {
                    const modal = document.querySelector('.ai-insights-modal');
                    if (modal) modal.remove();
                }
            });
        }

        // Attach click listeners for most played songs
        const songItems = insightsDiv.querySelectorAll('.insight-song-item');
        songItems.forEach(item => {
            item.addEventListener('click', function() {
                const songId = this.getAttribute('data-song-id');
                if (window.player && songId) {
                    player.playRecommendation(songId);
                }
            });
            // Keyboard accessibility
            item.addEventListener('keydown', function(e) {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    const songId = this.getAttribute('data-song-id');
                    if (window.player && songId) {
                        player.playRecommendation(songId);
                    }
                }
            });
        });

        // Attach click listeners for smart action buttons
        const smartBtns = insightsDiv.querySelectorAll('.insight-card.actions:nth-of-type(6) .smart-action-btn');
        if (smartBtns.length === 4) {
            smartBtns[0].addEventListener('click', () => player.createSmartPlaylist('happy'));
            smartBtns[1].addEventListener('click', () => player.createSmartPlaylist('calm'));
            smartBtns[2].addEventListener('click', () => player.createSmartPlaylist(null, 'indian'));
            smartBtns[3].addEventListener('click', () => player.createSmartPlaylist('energetic', null, 180));
        }

        // Attach click listeners for personal album buttons
        const albumBtns = insightsDiv.querySelectorAll('.insight-card.actions:nth-of-type(7) .smart-action-btn');
        if (albumBtns.length === 4) {
            albumBtns[0].addEventListener('click', () => player.createPersonalAlbum('favorites'));
            albumBtns[1].addEventListener('click', () => player.createPersonalAlbum('recent'));
            albumBtns[2].addEventListener('click', () => player.createPersonalAlbum('most-played'));
            albumBtns[3].addEventListener('click', () => player.createPersonalAlbum('discovery'));
        }

        // Focus modal for accessibility
        setTimeout(() => { insightsDiv.focus(); }, 10);
        // Add click outside to close
        insightsDiv.addEventListener('click', (e) => {
            if (e.target === insightsDiv) {
                if (window.player && typeof player.closeAIInsights === 'function') {
                    player.closeAIInsights();
                } else {
                    const modal = document.querySelector('.ai-insights-modal');
                    if (modal) modal.remove();
                }
            }
        });
        // Add escape key to close
        const escapeHandler = (e) => {
            if (e.key === 'Escape') {
                if (window.player && typeof player.closeAIInsights === 'function') {
                    player.closeAIInsights();
                } else {
                    const modal = document.querySelector('.ai-insights-modal');
                    if (modal) modal.remove();
                }
                document.removeEventListener('keydown', escapeHandler);
            }
        };
        document.addEventListener('keydown', escapeHandler);
    }

    /**
     * Close AI insights modal
     */
    closeAIInsights() {
        const insightsModal = document.querySelector('.ai-insights-modal');
        if (insightsModal) {
            insightsModal.remove();
        }
    }

    /**
     * Create personal album
     */
    async createPersonalAlbum(type) {
        try {
            console.log('Creating personal album:', type);
            this.showNotification(`Creating ${type} album... 📁`, 'info');
            
            const response = await fetch(`/ai/personal-album?type=${type}`);
            console.log('Personal album response:', response);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }
            
            const result = await response.json();
            console.log('Personal album result:', result);
            
            if (result.success && result.album && result.album.length > 0) {
                this.showPersonalAlbum(result.album, result.type, result.description);
                this.showNotification(`${result.type} album created with ${result.album.length} songs! 🎵`, 'success');
            } else {
                this.showNotification(`No songs found for ${type} album. Try playing more songs first!`, 'info');
            }
        } catch (error) {
            console.error('Error creating personal album:', error);
            this.showNotification('Error creating personal album. Please try again.', 'error');
        }
    }

    /**
     * Show personal album
     */
    showPersonalAlbum(album, type, description) {
        // Remove existing personal album
        const existingAlbum = document.querySelector('.personal-album');
        if (existingAlbum) {
            existingAlbum.remove();
        }

        const albumDiv = document.createElement('div');
        albumDiv.className = 'personal-album';
        albumDiv.innerHTML = `
            <div class="album-header">
                <h4>📁 ${type.charAt(0).toUpperCase() + type.slice(1)} Album</h4>
                <p>${description}</p>
                <button class="close-album" onclick="player.closePersonalAlbum()">×</button>
            </div>
            <div class="album-songs">
                ${album.map((song, index) => `
                    <div class="album-song-item" onclick="player.playAlbumSong('${song.id}')">
                        <div class="album-song-info">
                            <span class="album-number">${index + 1}</span>
                            <div class="album-song-details">
                                <h5>${song.title}</h5>
                                <p>${song.artist}</p>
                                ${song.ai_insights ? `
                                    <div class="album-ai-insights">
                                        ${song.ai_insights.detected_genres.map(genre => 
                                            `<span class="album-insight-tag genre">${genre}</span>`
                                        ).join('')}
                                        ${song.ai_insights.detected_moods.map(mood => 
                                            `<span class="album-insight-tag mood">${mood}</span>`
                                        ).join('')}
                                    </div>
                                ` : ''}
                            </div>
                        </div>
                        <div class="album-duration">${this.formatTime(song.duration)}</div>
                    </div>
                `).join('')}
            </div>
        `;

        // Insert after the song list
        const songList = this.elements.songList;
        songList.parentNode.insertBefore(albumDiv, songList.nextSibling);
    }

    /**
     * Close personal album
     */
    closePersonalAlbum() {
        const personalAlbum = document.querySelector('.personal-album');
        if (personalAlbum) {
            personalAlbum.remove();
        }
    }

    /**
     * Play a song from personal album
     */
    playAlbumSong(songId) {
        const songIndex = this.songs.findIndex(song => song.id === songId);
        if (songIndex !== -1) {
            this.selectSong(songIndex);
            this.togglePlay();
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
        
        // Show volume info
        const volumeInfo = document.getElementById('volumeInfo');
        if (volumeInfo) {
            const volumePercent = Math.round(this.volume * 100);
            volumeInfo.textContent = `Volume: ${volumePercent}%`;
            volumeInfo.style.display = 'block';
            
            // Hide after 2 seconds
            setTimeout(() => {
                volumeInfo.style.display = 'none';
            }, 2000);
        }
        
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
     * Update the player display
     */
    updatePlayerDisplay() {
        if (this.currentSong === null || !this.songs[this.currentSong]) {
            this.elements.songTitle.textContent = 'Select a song';
            this.elements.songArtist.textContent = 'Upload your music files';
            this.elements.songAlbum.style.display = 'none';
            this.elements.albumIcon.style.display = 'flex';
            this.elements.albumArt.style.display = 'none';
            return;
        }

        const song = this.songs[this.currentSong];
        
        // Update text content
        this.elements.songTitle.textContent = song.title;
        this.elements.songArtist.textContent = song.artist;
        
        // Update album information
        if (song.album && song.album !== 'Unknown Album') {
            this.elements.songAlbum.textContent = song.album;
            this.elements.songAlbum.style.display = 'block';
        } else {
            this.elements.songAlbum.style.display = 'none';
        }
        
        // Update album artwork
        if (song.album_art) {
            this.elements.albumArt.src = song.album_art;
            this.elements.albumArt.style.display = 'block';
            this.elements.albumIcon.style.display = 'none';
            
            // Handle image load error
            this.elements.albumArt.onerror = () => {
                this.elements.albumArt.style.display = 'none';
                this.elements.albumIcon.style.display = 'flex';
            };
        } else {
            this.elements.albumArt.style.display = 'none';
            this.elements.albumIcon.style.display = 'flex';
        }
    }

    /**
     * Update song selection in the list
     */
    updateSongSelection() {
        document.querySelectorAll('.song-item').forEach((item, i) => {
            item.classList.toggle('selected', i === this.currentSong);
            item.setAttribute('aria-selected', i === this.currentSong);
        });
    }

    /**
     * Load audio file
     */
    loadAudio(url) {
        // Reset progress
        this.elements.progressFill.style.width = '0%';
        this.elements.currentTime.textContent = '0:00';
        
        if (this.currentSong !== null) {
            this.elements.totalTime.textContent = this.formatTime(this.songs[this.currentSong].duration);
        }
        
        // Load audio
        this.audio.src = url;
        this.audio.load();
        
        // Auto-play if currently playing
        if (this.isPlaying) {
            this.audio.play().catch(e => {
                console.error('Error playing audio:', e);
                this.showNotification('Error playing this song', 'error');
            });
        }
    }

    /**
     * Update play button state
     */
    updatePlayButton() {
        const playBtn = this.elements.playBtn;
        if (this.isPlaying) {
            playBtn.innerHTML = '⏸';
            playBtn.setAttribute('aria-label', 'Pause');
        } else {
            playBtn.innerHTML = '▶';
            playBtn.setAttribute('aria-label', 'Play');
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
        const loadingIndicator = document.getElementById('loadingIndicator');
        
        if (loading) {
            if (musicIcon) {
            musicIcon.style.opacity = '0.5';
            musicIcon.innerHTML = '<div class="loading-spinner"></div>';
            }
            if (loadingIndicator) {
                loadingIndicator.style.display = 'flex';
            }
        } else {
            if (musicIcon) {
            musicIcon.style.opacity = '1';
            musicIcon.innerHTML = '';
                musicIcon.appendChild(document.createTextNode('♪'));
            }
            if (loadingIndicator) {
                loadingIndicator.style.display = 'none';
            }
        }
    }

    /**
     * Show notification to user
     */
    showNotification(message, type = 'info') {
        // Remove existing notifications
        document.querySelectorAll('.notification').forEach(n => n.remove());
        
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        notification.setAttribute('role', 'alert');
        notification.setAttribute('aria-live', 'polite');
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

    // Enhanced drag and drop functionality
    const playerContainer = document.querySelector('.player-container');
    const dragIndicator = document.getElementById('dragIndicator');
    
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        playerContainer.addEventListener(eventName, preventDefaults, false);
        document.body.addEventListener(eventName, preventDefaults, false);
    });

    function preventDefaults(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    ['dragenter', 'dragover'].forEach(eventName => {
        playerContainer.addEventListener(eventName, highlight, false);
        document.body.addEventListener(eventName, showDragIndicator, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        playerContainer.addEventListener(eventName, unhighlight, false);
        document.body.addEventListener(eventName, hideDragIndicator, false);
    });

    function highlight(e) {
        // Only highlight if dragging over the player container
        if (e.target.closest('.player-container')) {
        playerContainer.classList.add('drag-over');
        }
    }

    function unhighlight(e) {
        // Only unhighlight if leaving the player container completely
        if (!e.target.closest('.player-container')) {
        playerContainer.classList.remove('drag-over');
        }
    }

    function showDragIndicator(e) {
        // Check if dragging audio files
        if (e.dataTransfer.types.includes('Files')) {
            dragIndicator.classList.add('show');
        }
    }

    function hideDragIndicator(e) {
        dragIndicator.classList.remove('show');
    }

    playerContainer.addEventListener('drop', handleDrop, false);

    function handleDrop(e) {
        const dt = e.dataTransfer;
        const files = dt.files;
        
        if (files.length > 0) {
            // Validate files before uploading
            const audioFiles = Array.from(files).filter(file => {
                const allowedTypes = ['audio/mpeg', 'audio/wav', 'audio/ogg', 'audio/mp4', 'audio/flac', 'audio/aac'];
                return allowedTypes.some(type => file.type.startsWith('audio/')) || 
                       file.name.match(/\.(mp3|wav|ogg|m4a|flac|aac|wma)$/i);
            });

            if (audioFiles.length > 0) {
                player.uploadFiles(audioFiles);
                player.showNotification(`Dropped ${audioFiles.length} music file${audioFiles.length !== 1 ? 's' : ''}`, 'success');
            } else {
                player.showNotification('Please drop valid audio files only', 'error');
            }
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