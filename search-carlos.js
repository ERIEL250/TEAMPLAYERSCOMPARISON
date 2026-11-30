const axios = require('axios');

const API_FOOTBALL_KEY = 'd95b87b426msh5bd2c5e5a7e381fp1b2d8ajsn3c1e9b8f8e7';

async function searchCarlos() {
  console.log('=== Searching for all Carlos players in Premier League ===\n');
  
  try {
    // Direct player search for "Barba"
    console.log('=== Direct player search for "Barba" or "Barebba" ===\n');
    const playerSearch = await axios.get('https://v3.football.api-sports.io/players', {
      headers: { 'x-apisports-key': API_FOOTBALL_KEY },
      params: { search: 'Barba', season: 2024 }
    });
    
    console.log(`Found ${playerSearch.data.response.length} players matching "Barba":`);
    playerSearch.data.response.forEach(p => {
      console.log(`  - ${p.player.name} (Team: ${p.statistics?.[0]?.team.name || 'Unknown'}) - Photo: ${p.player.photo}`);
    });
    
    // Search for "Carlos"
    const carlosSearch = await axios.get('https://v3.football.api-sports.io/players', {
      headers: { 'x-apisports-key': API_FOOTBALL_KEY },
      params: { search: 'Carlos', season: 2024 }
    });
    
    console.log(`\nFound ${carlosSearch.data.response.length} players matching "Carlos":`);
    carlosSearch.data.response.slice(0, 10).forEach(p => {
      console.log(`  - ${p.player.name} (Team: ${p.statistics?.[0]?.team.name || 'Unknown'}) - Photo: ${p.player.photo}`);
    });
    
    // Show Manchester United squad again
    console.log('\n=== Manchester United full squad (all 34 players) ===\n');
    const squadResponse = await axios.get('https://v3.football.api-sports.io/players/squads', {
      headers: { 'x-apisports-key': API_FOOTBALL_KEY },
      params: { team: 33 }
    });
    
    const squad = squadResponse.data.response[0]?.players || [];
    squad.forEach(p => {
      console.log(`  - ${p.name} - Photo: ${p.photo}`);
    });
    
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

searchCarlos();