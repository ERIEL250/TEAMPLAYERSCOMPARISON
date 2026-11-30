import React, { useState } from 'react';
import { playerPhotoService } from '../../services/playerPhotoService';
import './PlayerPhotoAdmin.css';

const PlayerPhotoAdmin = ({ player, team, onClose }) => {
  const [searchQuery, setSearchQuery] = useState(player.name);
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [uploadUrl, setUploadUrl] = useState('');

  const handleSearch = async () => {
    setIsSearching(true);
    setSearchResults([]);
    
    try {
      const searchUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(searchQuery)} football player portrait&gsrlimit=10&prop=imageinfo&iiprop=url|size&format=json&origin=*`;
      const response = await fetch(searchUrl);
      const data = await response.json();
      
      if (data.query && data.query.pages) {
        const results = Object.values(data.query.pages).map(page => ({
          id: page.pageid,
          title: page.title,
          url: page.imageinfo?.[0]?.url,
          width: page.imageinfo?.[0]?.width,
          height: page.imageinfo?.[0]?.height
        })).filter(r => r.url);
        setSearchResults(results);
      }
    } catch (error) {
      console.error('Search error:', error);
    }
    
    setIsSearching(false);
  };

  const handleSelectPhoto = async (photoUrl) => {
    const playerId = `${team.id}-${player.id}`;
    await playerPhotoService.cachePhoto(playerId, player.name, {
      url: photoUrl,
      width: 200,
      height: 200,
      attribution: 'User selected',
      license: 'Custom'
    });
    onClose();
  };

  const handleManualUpload = async () => {
    if (!uploadUrl.trim()) return;
    
    const playerId = `${team.id}-${player.id}`;
    await playerPhotoService.cachePhoto(playerId, player.name, {
      url: uploadUrl.trim(),
      width: 200,
      height: 200,
      attribution: 'Manual upload',
      license: 'Custom'
    });
    onClose();
  };

  const handleClearCache = async () => {
    await playerPhotoService.clearCache();
    onClose();
  };

  return (
    <div className="player-photo-admin-modal">
      <div className="admin-modal-content">
        <div className="admin-modal-header">
          <h3>Manage Photo: {player.name}</h3>
          <button className="close-btn" onClick={onClose}>×</button>
        </div>
        
        <div className="admin-modal-body">
          <div className="search-section">
            <h4>Search Wikimedia Commons</h4>
            <div className="search-controls">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search player name..."
                className="search-input"
              />
              <button onClick={handleSearch} disabled={isSearching} className="search-btn">
                {isSearching ? 'Searching...' : 'Search'}
              </button>
            </div>
            
            {searchResults.length > 0 && (
              <div className="search-results">
                {searchResults.map(result => (
                  <div key={result.id} className="search-result-item" onClick={() => handleSelectPhoto(result.url)}>
                    <img src={result.url} alt={result.title} className="result-thumbnail" />
                    <span className="result-title">{result.title}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <div className="upload-section">
            <h4>Manual Photo URL</h4>
            <div className="upload-controls">
              <input
                type="text"
                value={uploadUrl}
                onChange={(e) => setUploadUrl(e.target.value)}
                placeholder="Paste image URL..."
                className="upload-input"
              />
              <button onClick={handleManualUpload} className="upload-btn">Use Photo</button>
            </div>
          </div>
          
          <div className="cache-section">
            <h4>Cache Management</h4>
            <button onClick={handleClearCache} className="clear-cache-btn">Clear All Photo Cache</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlayerPhotoAdmin;