const axios = require('axios');

const API_FOOTBALL_KEY = 'd95b87b426msh5bd2c5e5a7e381fp1b2d8ajsn3c1e9b8f8e7';

async function showFullSquad() {
  console.log('=== Manchester United Full Squad (30 players) ===\n');
  
  try {
    const squadResponse = await axios.get('https://v3.football.api-sports.io/players/squads', {
      headers: { 'x-apisports-key': API_FOOTBALL_KEY },
      params: { team: 33 }
    });
    
    const squad = squadResponse.data.response[0]?.players || [];
    console.log(`Total players from API: ${squad.length}\n`);
    
    squad.forEach((p, i) => {
      console.log(`${i + 1}. ${p.name} | ID: ${p.id} | Position: ${p.position} | Photo: ${p.photo}`);
    });
    
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

showFullSquad();