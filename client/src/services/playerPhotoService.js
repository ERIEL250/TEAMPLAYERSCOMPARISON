class PlayerPhotoService {
  constructor() {
    this.dbName = 'PlayerPhotoCache';
    this.dbVersion = 1;
    this.db = null;
    this.initDB();
  }

  async initDB() {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.dbVersion);
      
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve(this.db);
      };
      
      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains('photos')) {
          const store = db.createObjectStore('photos', { keyPath: 'playerId' });
          store.createIndex('playerName', 'playerName', { unique: false });
        }
      };
    });
  }

  async searchWikimediaCommons(playerName) {
    const searchQuery = encodeURIComponent(`${playerName} football player portrait`);
    const searchUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${searchQuery}&gsrlimit=5&prop=imageinfo&iiprop=url|size|extmetadata&format=json&origin=*`;
    
    try {
      const response = await fetch(searchUrl);
      const data = await response.json();
      
      if (!data.query || !data.query.pages) {
        return null;
      }
      
      const pages = Object.values(data.query.pages).sort((a, b) => a.index - b.index);
      
      for (const page of pages) {
        if (page.imageinfo && page.imageinfo[0]) {
          const info = page.imageinfo[0];
          if (info.width >= 100 && info.height >= 100) {
            return {
              url: info.url,
              width: info.width,
              height: info.height,
              attribution: info.extmetadata?.Artist?.value || 'Wikimedia Commons',
              license: info.extmetadata?.LicenseShortName?.value || 'Unknown'
            };
          }
        }
      }
      
      return null;
    } catch (error) {
      console.error('Wikimedia search error:', error);
      return null;
    }
  }

  async getPlayerPhoto(player, team) {
    const playerId = `${team.id}-${player.id}`;
    
    try {
      const cached = await this.getCachedPhoto(playerId);
      if (cached) {
        return cached;
      }
      
      const photoData = await this.searchWikimediaCommons(player.name);
      if (photoData) {
        await this.cachePhoto(playerId, player.name, photoData);
        return photoData;
      }
      
      return null;
    } catch (error) {
      console.error('Error getting player photo:', error);
      return null;
    }
  }

  async getCachedPhoto(playerId) {
    if (!this.db) await this.initDB();
    
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['photos'], 'readonly');
      const store = transaction.objectStore('photos');
      const request = store.get(playerId);
      
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async cachePhoto(playerId, playerName, photoData) {
    if (!this.db) await this.initDB();
    
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['photos'], 'readwrite');
      const store = transaction.objectStore('photos');
      const record = {
        playerId,
        playerName,
        ...photoData,
        timestamp: Date.now()
      };
      const request = store.put(record);
      
      request.onsuccess = () => resolve(record);
      request.onerror = () => reject(request.error);
    });
  }

  async clearCache() {
    if (!this.db) await this.initDB();
    
    return new Promise((resolve, reject) => {
      const transaction = this.db.transaction(['photos'], 'readwrite');
      const store = transaction.objectStore('photos');
      const request = store.clear();
      
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }
}

export const playerPhotoService = new PlayerPhotoService();