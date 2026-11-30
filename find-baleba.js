const axios = require('axios');

const API_FOOTBALL_KEY = 'd95b87b426msh5bd2c5e5a7e381fp1b2d8ajsn3c1e9b8f8e7';

async function findBaleba() {
  console.log('=== Finding Carlos Baleba in Manchester United squad ===\n');
  
  try {
    // Get full Manchester United squad
    const squadResponse = await axios.get('https://v3.football.api-sports.io/players/squads', {
      headers: { 'x-apisports-key': API_FOOTBALL_KEY },
      params: { team: 33 }
    });
    
    const squad = squadResponse.data.response[0]?.players || [];
    
    // Find Baleba
    const baleba = squad.find(p => p.name.includes('Baleba') || p.name.includes('Carlos'));
    
    if (baleba) {
      console.log('✅ FOUND Carlos Baleba!');
      console.log(`  Name: ${baleba.name}`);
      console.log(`  ID: ${baleba.id}`);
      console.log(`  Position: ${baleba.position}`);
      console.log(`  Photo URL: ${baleba.photo}`);
      
      // Test fetching his individual photo
      console.log('\n=== Fetching individual player data for Carlos Baleba ===\n');
      const playerResponse = await axios.get('https://v3.football.api-sports.io/players', {
        headers: { 'x-apisports-key': API_FOOTBALL_KEY },
        params: { id: baleba.id, season: 2024 }
      });
      
      console.log('Individual player response:');
      console.log(JSON.stringify(playerResponse.data.response[0], null, 2));
      
    } else {
      console.log('Listing all squad players to find Baleba:');
      squad.forEach((p, i) => {
        console.log(`${i + 1}. ${p.name} - ID: ${p.id} - Photo: ${p.photo}`);
      });
    }
    
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

findBaleba();