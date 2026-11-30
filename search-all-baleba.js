const axios = require('axios');

const API_FOOTBALL_KEY = 'd95b87b426msh5bd2c5e5a7e381fp1b2d8ajsn3c1e9b8f8e7';

async function searchAllBaleba() {
  console.log('=== Searching for "Baleba" in all players ===\n');
  
  try {
    // Search for "Baleba" with different spellings
    const searchTerms = ['Baleba', 'Balogun', 'Baldwin', 'Bamba', 'Bailly', 'Borges', 'Sancho', 'Antony'];
    
    for (const term of searchTerms) {
      const searchResponse = await axios.get('https://v3.football.api-sports.io/players', {
        headers: { 'x-apisports-key': API_FOOTBALL_KEY },
        params: { search: term, season: 2024 }
      });
      
      if (searchResponse.data.response.length > 0) {
        console.log(`\nFound ${searchResponse.data.response.length} players matching "${term}":`);
        searchResponse.data.response.forEach(p => {
          console.log(`  - ${p.player.name} (Team: ${p.statistics?.[0]?.team.name || 'Unknown'}, ID: ${p.player.id})`);
          console.log(`    Photo: ${p.player.photo}`);
        });
      }
      
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    // List all Manchester United players with their full names
    console.log('\n=== Manchester United FULL squad (all 34 players) ===\n');
    const squadResponse = await axios.get('https://v3.football.api-sports.io/players/squads', {
      headers: { 'x-apisports-key': API_FOOTBALL_KEY },
      params: { team: 33 }
    });
    
    const squad = squadResponse.data.response[0]?.players || [];
    squad.forEach((p, i) => {
      console.log(`${i + 1}. ${p.name} - Position: ${p.position} - Photo: ${p.photo}`);
    });
    
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

searchAllBaleba();