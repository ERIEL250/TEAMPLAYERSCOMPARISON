const axios = require('axios');

const API_FOOTBALL_BASE = 'https://v3.football.api-sports.io';
const API_KEY = '4f7f89d7545949e771f343722281ea43';

async function testResponseStructure() {
  console.log('=== Testing API Response Structure ===\n');
  
  try {
    // Get Manchester United squad
    const squadResponse = await axios.get(`${API_FOOTBALL_BASE}/players/squads`, {
      params: { team: 33 },
      headers: { 'x-apisports-key': API_KEY },
      timeout: 15000
    });
    
    console.log('SQUAD RESPONSE STRUCTURE:');
    console.log('  - response[0] has:', Object.keys(squadResponse.data.response[0]));
    console.log('  - First player structure:', JSON.stringify(squadResponse.data.response[0].players[0], null, 2));
    
    // Now test individual player endpoint
    console.log('\n=== Testing Individual Player Endpoint ===\n');
    const playerResponse = await axios.get(`${API_FOOTBALL_BASE}/players`, {
      params: { id: 886 }, // Diogo Dalot
      headers: { 'x-apisports-key': API_KEY },
      timeout: 15000
    });
    
    console.log('PLAYER RESPONSE STRUCTURE:');
    console.log('  - response[0] has:', Object.keys(playerResponse.data.response[0]));
    console.log('  - response[0].player structure:', JSON.stringify(playerResponse.data.response[0].player, null, 2).substring(0, 300));
    
  } catch (error) {
    console.error('Error:', error.response?.data || error.message);
  }
}

testResponseStructure();