const axios = require('axios');

const API_FOOTBALL_KEY = 'd95b87b426msh5bd2c5e5a7e381fp1b2d8ajsn3c1e9b8f8e7';

async function searchBaleba() {
  console.log('=== Searching for Carlos Baleba ===\n');
  
  try {
    // Search for "Baleba"
    const balebaSearch = await axios.get('https://v3.football.api-sports.io/players', {
      headers: { 'x-apisports-key': API_FOOTBALL_KEY },
      params: { search: 'Baleba', season: 2024 }
    });
    
    console.log(`Found ${balebaSearch.data.response.length} players matching "Baleba":`);
    balebaSearch.data.response.forEach(p => {
      console.log(`  - ${p.player.name} (Team: ${p.statistics?.[0]?.team.name || 'Unknown'}, ID: ${p.player.id})`);
      console.log(`    Photo: ${p.player.photo}`);
    });
    
    // Also check Manchester United squad again for any Baleba-like names
    console.log('\n=== Manchester United squad player names containing "Ba" ===\n');
    const squadResponse = await axios.get('https://v3.football.api-sports.io/players/squads', {
      headers: { 'x-apisports-key': API_FOOTBALL_KEY },
      params: { team: 33 }
    });
    
    const squad = squadResponse.data.response[0]?.players || [];
    const baPlayers = squad.filter(p => p.name.toLowerCase().includes('ba'));
    baPlayers.forEach(p => {
      console.log(`  - ${p.name} - Photo: ${p.photo}`);
    });
    
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

searchBaleba();