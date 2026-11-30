const axios = require('axios');

const API_FOOTBALL_BASE = 'https://v3.football.api-sports.io';
const API_KEY = '4f7f89d7545949e771f343722281ea43';

async function testApiFootball() {
  console.log('=== Testing API-Football (v3.9.3) ===\n');
  
  try {
    // First, let's search for Manchester United team
    console.log('1. Searching for Manchester United team...');
    const teamResponse = await axios.get(`${API_FOOTBALL_BASE}/teams`, {
      params: { search: 'Manchester United' },
      headers: { 'x-apisports-key': API_KEY },
      timeout: 15000
    });
    
    console.log(`Found ${teamResponse.data.results} teams`);
    if (teamResponse.data.response.length > 0) {
      const team = teamResponse.data.response[0];
      console.log(`Team: ${team.team.name}, ID: ${team.team.id}`);
      console.log(`Logo: ${team.team.logo}\n`);
      
      // Now get the squad for Manchester United
      console.log('2. Getting Manchester United squad...');
      const squadResponse = await axios.get(`${API_FOOTBALL_BASE}/players/squads`, {
        params: { team: team.team.id },
        headers: { 'x-apisports-key': API_KEY },
        timeout: 15000
      });
      
      console.log(`Squad response results: ${squadResponse.data.results}`);
      
      if (squadResponse.data.response.length > 0) {
        const squadData = squadResponse.data.response[0];
        const players = squadData.players || [];
        console.log(`Found ${players.length} players in squad\n`);
        
        // List all player names with photos
        console.log('3. Manchester United squad (first 15 players):');
        players.slice(0, 15).forEach((p, index) => {
          console.log(`  ${index + 1}. ${p.name} (ID: ${p.id}) - Photo: ${p.photo}`);
        });
        
        // Search for any Carlos players
        console.log('\n4. Searching for Carlos players...');
        const carlosPlayers = players.filter(p => 
          p.name.toLowerCase().includes('carlos')
        );
        console.log(`Found ${carlosPlayers.length} Carlos players:`);
        carlosPlayers.forEach(p => {
          console.log(`  - ${p.name}: ${p.photo}`);
        });
        
        // Test Wikimedia Commons search for Manchester United players
        console.log('\n=== Testing Wikimedia Commons Search ===\n');
        const wikimediaUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=Manchester United football player portrait&gsrlimit=5&prop=imageinfo&iiprop=url|size&format=json&origin=*`;
        
        const wikimediaResponse = await axios.get(wikimediaUrl);
        console.log('Wikimedia search results:');
        if (wikimediaResponse.data.query?.pages) {
          Object.values(wikimediaResponse.data.query.pages).forEach(page => {
            if (page.imageinfo && page.imageinfo[0]) {
              console.log(`  - ${page.title}: ${page.imageinfo[0].url}`);
            }
          });
        }
        
        // Let's also search for a specific Manchester United player we know exists
        console.log('\n5. Direct player search for "Marcus Rashford"...');
        const rashfordResponse = await axios.get(`${API_FOOTBALL_BASE}/players`, {
          params: { search: 'Rashford', team: team.team.id },
          headers: { 'x-apisports-key': API_KEY },
          timeout: 15000
        });
        
        console.log(`Rashford search found ${rashfordResponse.data.results} players:`);
        rashfordResponse.data.response.forEach(p => {
          console.log(`  - ${p.player.name}: ${p.player.photo}`);
        });
      }
    }
    
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
    console.error('Status:', error.response?.status);
  }
}

testApiFootball();