const axios = require('axios');

const API_FOOTBALL_KEY = 'd95b87b426msh5bd2c5e5a7e381fp1b2d8ajsn3c1e9b8f8e7';

async function findEverton() {
  console.log('=== Searching for Everton team ===\n');
  
  try {
    // Get all Premier League teams
    const teamsResponse = await axios.get('https://v3.football.api-sports.io/teams', {
      headers: { 'x-apisports-key': API_FOOTBALL_KEY },
      params: { league: 39, season: 2024 }
    });
    
    const premierLeagueTeams = teamsResponse.data.response;
    console.log(`Found ${premierLeagueTeams.length} Premier League teams:\n`);
    
    premierLeagueTeams.forEach(team => {
      console.log(`- ${team.team.name} (ID: ${team.team.id})`);
    });
    
    // Find Everton
    const everton = premierLeagueTeams.find(t => t.team.name.toLowerCase().includes('everton'));
    if (everton) {
      console.log(`\n✅ Found Everton! ID: ${everton.team.id}`);
    }
    
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

findEverton();