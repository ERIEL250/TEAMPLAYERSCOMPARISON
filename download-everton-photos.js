const axios = require('axios');
const fs = require('fs');
const path = require('path');

const API_FOOTBALL_KEY = 'd95b87b426msh5bd2c5e5a7e381fp1b2d8ajsn3c1e9b8f8e7';
const OUTPUT_FOLDER = path.join(__dirname, 'everton-photos');

async function downloadEvertonPhotos() {
  console.log('=== Downloading Everton player photos ===\n');
  
  if (!fs.existsSync(OUTPUT_FOLDER)) {
    fs.mkdirSync(OUTPUT_FOLDER, { recursive: true });
    console.log(`Created output folder: ${OUTPUT_FOLDER}\n`);
  }
  
  try {
    // Find Everton team ID
    console.log('1. Searching for Everton team...');
    const teamsResponse = await axios.get('https://v3.football.api-sports.io/teams', {
      headers: { 'x-apisports-key': API_FOOTBALL_KEY },
      params: { league: 39, season: 2024, search: 'Everton' }
    });
    
    const evertonTeam = teamsResponse.data.response.find(t => t.team.name.includes('Everton'));
    if (!evertonTeam) {
      console.error('Everton team not found!');
      return;
    }
    
    const evertonId = evertonTeam.team.id;
    console.log(`Found Everton! Team ID: ${evertonId}\n`);
    
    // Get Everton squad
    console.log('2. Getting Everton squad...');
    const squadResponse = await axios.get('https://v3.football.api-sports.io/players/squads', {
      headers: { 'x-apisports-key': API_FOOTBALL_KEY },
      params: { team: evertonId }
    });
    
    const squad = squadResponse.data.response[0]?.players || [];
    console.log(`Found ${squad.length} players in Everton squad\n`);
    
    // Download each player photo
    console.log('3. Downloading player photos...\n');
    let downloaded = 0;
    
    for (const player of squad) {
      try {
        const safeName = player.name.replace(/[^a-zA-Z0-9]/g, '_');
        const fileName = `${safeName}_ID${player.id}.png`;
        const filePath = path.join(OUTPUT_FOLDER, fileName);
        
        if (fs.existsSync(filePath)) {
          console.log(`✅ Already downloaded: ${player.name}`);
          downloaded++;
          continue;
        }
        
        console.log(`Downloading: ${player.name}...`);
        const photoResponse = await axios.get(player.photo, { responseType: 'stream' });
        const writer = fs.createWriteStream(filePath);
        photoResponse.data.pipe(writer);
        
        await new Promise((resolve, reject) => {
          writer.on('finish', resolve);
          writer.on('error', reject);
        });
        
        console.log(`✅ Saved: ${fileName}`);
        downloaded++;
        await new Promise(resolve => setTimeout(resolve, 200));
        
      } catch (downloadError) {
        console.log(`❌ Failed to download ${player.name}: ${downloadError.message}`);
      }
    }
    
    console.log(`\n=== Download complete! ${downloaded}/${squad.length} photos saved to ${OUTPUT_FOLDER} ===`);
    
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

downloadEvertonPhotos();