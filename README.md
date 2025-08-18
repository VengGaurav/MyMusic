# 🎵 Magical Music Player

A beautiful, responsive web-based music player with drag-and-drop functionality, built with Flask and modern web technologies.

![Magical Music Player](https://img.shields.io/badge/Status-Ready%20to%20Deploy-brightgreen)
![Python](https://img.shields.io/badge/Python-3.7+-blue)
![Flask](https://img.shields.io/badge/Flask-2.0+-lightgrey)
![License](https://img.shields.io/badge/License-MIT-green)

## ✨ Features

### 🎼 **Music Management**
- **Drag & Drop Upload**: Simply drag music files onto the player
- **Multiple File Support**: Upload multiple audio files at once
- **Format Support**: MP3, WAV, OGG, M4A, FLAC, AAC, WMA
- **Metadata Extraction**: Automatic title and artist detection
- **File Validation**: Smart file type checking

### 🎮 **Player Controls**
- **Play/Pause**: Space bar or click
- **Previous/Next**: Arrow keys or buttons
- **Volume Control**: Mouse wheel or arrow keys
- **Progress Bar**: Click to seek, drag to scrub
- **Keyboard Shortcuts**: Full keyboard navigation

### 🎨 **User Interface**
- **Responsive Design**: Works on desktop, tablet, and mobile
- **Dark Theme**: Beautiful space-themed interface
- **Accessibility**: Screen reader support and keyboard navigation
- **Touch Friendly**: Optimized for touch devices
- **Stable UI**: No distracting animations

### 🔧 **Advanced Features**
- **Playlist Statistics**: Song count and total duration
- **Real-time Updates**: Live progress and time display
- **Error Handling**: Graceful error recovery
- **Loading States**: Visual feedback during operations
- **Notifications**: User-friendly status messages

## 🚀 Quick Start

### Prerequisites
- Python 3.7 or higher
- pip (Python package installer)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/magical-music-player.git
   cd magical-music-player
   ```

2. **Install dependencies**
   ```bash
   pip install -r requirements.txt
   ```

3. **Run the application**
   ```bash
   python app.py
   ```

4. **Open your browser**
   Navigate to `http://127.0.0.1:5000`

## 📁 Project Structure

```
marathi-songs-app/
├── app.py                 # Main Flask application
├── requirements.txt       # Python dependencies
├── README.md             # Project documentation
├── static/
│   ├── css/
│   │   └── style.css     # Main stylesheet
│   ├── js/
│   │   └── script.js     # JavaScript functionality
│   └── uploads/          # Music file storage
└── templates/
    └── index.html        # Main HTML template
```

## 🎯 Usage

### Uploading Music
1. **Drag & Drop**: Simply drag music files from your computer onto the player
2. **Click Upload**: Use the "Add Music Files" button to select files
3. **Multiple Files**: Select multiple files at once for batch upload

### Playing Music
1. **Select a Song**: Click on any song in the playlist
2. **Use Controls**: Play/pause, skip, or adjust volume
3. **Keyboard Shortcuts**: 
   - `Space` - Play/Pause
   - `←` - Previous Song
   - `→` - Next Song
   - `↑/↓` - Volume Control
   - `Ctrl+H` - Show keyboard shortcuts

### Managing Playlist
- **Delete Songs**: Click the trash icon next to any song
- **Refresh**: Use the refresh button to reload the playlist
- **Statistics**: View song count and total duration

## 🛠️ Technical Details

### Backend (Flask)
- **File Upload**: Secure file handling with validation
- **Metadata Extraction**: Uses mutagen library for audio metadata
- **Error Handling**: Comprehensive error management
- **API Endpoints**: RESTful API for file operations

### Frontend (HTML/CSS/JavaScript)
- **Responsive Design**: Mobile-first approach
- **Accessibility**: ARIA labels and keyboard navigation
- **Drag & Drop**: Native HTML5 drag and drop API
- **Modern CSS**: Flexbox, Grid, and CSS custom properties

### Supported Audio Formats
- **MP3** (.mp3)
- **WAV** (.wav)
- **OGG** (.ogg)
- **M4A** (.m4a)
- **FLAC** (.flac)
- **AAC** (.aac)
- **WMA** (.wma)

## 🎨 Customization

### Styling
The player uses CSS custom properties for easy theming:

```css
:root {
  --primary-color: #8b5cf6;
  --secondary-color: #f472b6;
  --background-color: #1a0b3d;
  --text-color: #e0e7ff;
}
```

### Configuration
Edit `app.py` to modify:
- Upload folder location
- Maximum file size
- Allowed file types
- Server settings

## 🔧 Development

### Running in Development Mode
```bash
python app.py
```

### Production Deployment
1. Set up a production WSGI server (Gunicorn, uWSGI)
2. Configure reverse proxy (Nginx, Apache)
3. Set environment variables for security
4. Use HTTPS for secure file uploads

### Environment Variables
```bash
export FLASK_ENV=production
export SECRET_KEY=your-secret-key
export MAX_CONTENT_LENGTH=33554432  # 32MB
```

## 🐛 Troubleshooting

### Common Issues

**File Upload Fails**
- Check file size (max 32MB)
- Verify file format is supported
- Ensure upload folder has write permissions

**Audio Won't Play**
- Check browser audio support
- Verify file isn't corrupted
- Try different audio format

**UI Not Responsive**
- Clear browser cache
- Check JavaScript console for errors
- Verify all static files are loading

## 📱 Browser Support

- **Chrome** 60+
- **Firefox** 55+
- **Safari** 12+
- **Edge** 79+
- **Mobile browsers** (iOS Safari, Chrome Mobile)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Flask** - Web framework
- **Mutagen** - Audio metadata handling
- **Google Fonts** - Typography
- **CSS Grid & Flexbox** - Layout system

## 📞 Support

If you encounter any issues or have questions:

1. Check the [Issues](https://github.com/yourusername/magical-music-player/issues) page
2. Create a new issue with detailed information
3. Include browser version and error messages

---

**Made with ❤️ for music lovers everywhere**

*Enjoy your magical music experience! 🎵✨*
