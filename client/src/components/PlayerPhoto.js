import React, { useState, useEffect } from 'react';
import { playerPhotoService } from '../services/playerPhotoService';
import './PlayerPhoto.css';

const PlayerPhoto = ({ player, team, size = 60, className = '', showAttribution = false }) => {
  const [photoUrl, setPhotoUrl] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [attribution, setAttribution] = useState(null);
  const playerInitials = player.name?.split(' ').map(n => n[0]).join('').toUpperCase() || '??';

  useEffect(() => {
    const loadPhoto = async () => {
      setIsLoading(true);
      setHasError(false);
      
      try {
        const photoData = await playerPhotoService.getPlayerPhoto(player, team);
        if (photoData) {
          setPhotoUrl(photoData.url);
          setAttribution({
            author: photoData.attribution,
            license: photoData.license
          });
        }
      } catch (error) {
        console.error('Error loading player photo:', error);
      }
      
      setIsLoading(false);
    };

    loadPhoto();
  }, [player.id, team.id]);

  const handleImageError = () => {
    setHasError(true);
    setPhotoUrl(null);
  };

  const handleImageLoad = () => {
    setIsLoading(false);
  };

  const fallbackUrl = `https://ui-avatars.com/api/?background=3b82f6&color=fff&size=${size}&bold=true&name=${encodeURIComponent(playerInitials)}&format=png`;

  return (
    <div className={`player-photo-container ${className}`} style={{ width: size, height: size }}>
      {isLoading && (
        <div className="photo-loading-placeholder" style={{ width: size, height: size }}>
          <div className="loading-spinner"></div>
        </div>
      )}
      
      {photoUrl && !hasError && (
        <img
          src={photoUrl}
          alt={player.name}
          className="player-photo"
          onLoad={handleImageLoad}
          onError={handleImageError}
          style={{ width: size, height: size }}
        />
      )}
      
      {(!photoUrl || hasError) && !isLoading && (
        <img
          src={fallbackUrl}
          alt={player.name}
          className="player-photo fallback"
          style={{ width: size, height: size }}
        />
      )}
      
      {showAttribution && attribution && (
        <div className="photo-attribution">
          <span className="attribution-text">{attribution.author}</span>
          <span className="license-text">({attribution.license})</span>
        </div>
      )}
    </div>
  );
};

export default PlayerPhoto;