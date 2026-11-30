const axios = require('axios');
const fs = require('fs');
const path = require('path');

const OUTPUT_FOLDER = path.join(__dirname, 'everton-photos');

// Everton squad from the UI screenshot
const evertonPlayers = [
  { name: 'Jordan Pickford', id: 599, position: 'Goalkeeper' },
  { name: 'Thomas King', id: 1878, position: 'Goalkeeper' },
  { name: 'Mark Travers', id: 2543, position: 'Goalkeeper' },
  { name: 'James Tarkowski', id: 602, position: 'Defence' },
  { name: 'Ainsley Maitland-Niles', id: 603, position: 'Defence' },
  { name: 'Michael Keane', id: 604, position: 'Defence' },
  { name: 'Vitalii Mykolenko', id: 605, position: 'Defence' },
  { name: 'Jarrad Branthwaite', id: 606, position: 'Defence' },
  { name: 'Jake O\'Brien', id: 102359, position: 'Defence' },
  { name: 'Christian Nørgaard', id: 1085, position: 'Midfield' },
  { name: 'James Garner', id: 610, position: 'Midfield' },
  { name: 'Hayden Hackney', id: 24646, position: 'Midfield' },
  { name: 'Kiernan Dewsbury Hall', id: 24647, position: 'Midfield' },
  { name: 'Carlos Alcaraz', id: 115368, position: 'Midfield' },
  { name: 'Merlin Röhl', id: 233049, position: 'Midfield' },
  { name: 'Harrison Armstrong', id: 253078, position: 'Midfield' },
  { name: 'Jack Grealish', id: 614, position: 'Offence' },
  { name: 'Brennan Johnson', id: 115369, position: 'Offence' },
  { name: 'Thierno Barry', id: 253080, position: 'Offence' },
  { name: 'Tyler Dibling', id: 253081, position: 'Offence' },
  { name: 'Briaden Graham', id: 253082, position: 'Offence' },
  { name: 'Tyrique George', id: 253083, position: 'Offence' }
];

async function downloadEvertonPhotos() {
  console.log('=== Downloading Everton player photos ===\n');
  
  if (!fs.existsSync(OUTPUT_FOLDER)) {
    fs.mkdirSync(OUTPUT_FOLDER, { recursive: true });
    console.log(`Created output folder: ${OUTPUT_FOLDER}\n`);
  }
  
  console.log(`Found ${evertonPlayers.length} Everton players from UI\n`);
  
  let downloaded = 0;
  let failed = 0;
  
  for (const player of evertonPlayers) {
    try {
      const safeName = player.name.replace(/[^a-zA-Z0-9]/g, '_');
      const fileName = `${safeName}_ID${player.id}.png`;
      const filePath = path.join(OUTPUT_FOLDER, fileName);
      const photoUrl = `https://media.api-sports.io/football/players/${player.id}.png`;
      
      if (fs.existsSync(filePath)) {
        console.log(`✅ Already downloaded: ${player.name}`);
        downloaded++;
        continue;
      }
      
      console.log(`Downloading: ${player.name}...`);
      const photoResponse = await axios.get(photoUrl, { responseType: 'stream' });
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
      failed++;
    }
  }
  
  console.log(`\n=== Download complete! ===`);
  console.log(`✅ Successfully downloaded: ${downloaded}/${evertonPlayers.length}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`📂 Photos saved to: ${OUTPUT_FOLDER}`);
}

downloadEvertonPhotos();