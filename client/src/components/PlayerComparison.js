import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useAppContext } from '../contexts/AppContext';
import PlayerImage from './PlayerImage';
import './PlayerComparison.css';

const POSITIONS = [
  { id: 'GK', name: 'Goalkeeper' },
  { id: 'CB', name: 'Centre-Back' },
  { id: 'LB', name: 'Left-Back' },
  { id: 'RB', name: 'Right-Back' },
  { id: 'CDM', name: 'Defensive Midfielder' },
  { id: 'CM', name: 'Central Midfielder' },
  { id: 'CAM', name: 'Attacking Midfielder' },
  { id: 'LW', name: 'Left Winger' },
  { id: 'RW', name: 'Right Winger' },
  { id: 'ST', name: 'Striker' },
];

const STORAGE_KEY = 'player-comparison-data';

const normalizePosition = (position) => {
  const pos = position?.toUpperCase() || '';
  if (pos.includes('GOALKEEPER') || pos === 'GK') return 'GK';
  if (pos.includes('CENTRE-BACK') || pos.includes('CENTER-BACK') || pos === 'CB') return 'CB';
  if (pos.includes('LEFT-BACK') || pos.includes('LEFT BACK') || pos === 'LB') return 'LB';
  if (pos.includes('RIGHT-BACK') || pos.includes('RIGHT BACK') || pos === 'RB') return 'RB';
  if (pos.includes('DEFENSIVE MIDFIELD') || pos === 'CDM' || pos === 'DM') return 'CDM';
  if (pos.includes('CENTRAL MIDFIELD') || pos === 'CM' || pos.includes('MIDFIELDER')) return 'CM';
  if (pos.includes('ATTACKING MIDFIELD') || pos === 'CAM' || pos === 'AM') return 'CAM';
  if (pos.includes('LEFT WING') || pos === 'LW' || pos.includes('LEFT WINGER')) return 'LW';
  if (pos.includes('RIGHT WING') || pos === 'RW' || pos.includes('RIGHT WINGER')) return 'RW';
  if (pos.includes('STRIKER') || pos.includes('FORWARD') || pos === 'ST' || pos === 'CF') return 'ST';
  return null;
};

const shuffleArray = (array) => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

const generateCrossTeamPairings = (teamAPlayers, teamBPlayers) => {
  const pairings = [];
  
  teamAPlayers.forEach(playerA => {
    teamBPlayers.forEach(playerB => {
      if (playerA.id !== playerB.id) {
        pairings.push([playerA, playerB]);
      }
    });
  });
  
  return shuffleArray(pairings);
};

const PlayerComparison = () => {
  const { teamA, teamB, teamAPlayers, teamBPlayers } = useAppContext().state;

  const [selectedPosition, setSelectedPosition] = useState('GK');
  const [comparisonData, setComparisonData] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });
  const [currentPairIndex, setCurrentPairIndex] = useState(0);
  const [showResults, setShowResults] = useState(false);

  const allPlayers = useMemo(() => {
    if (!teamA || !teamB) return [];
    return [
      ...teamAPlayers.map(p => ({
        ...p,
        teamId: teamA.id,
        teamName: teamA.name,
        teamCrest: teamA.crest,
      })),
      ...teamBPlayers.map(p => ({
        ...p,
        teamId: teamB.id,
        teamName: teamB.name,
        teamCrest: teamB.crest,
      })),
    ];
  }, [teamA, teamB, teamAPlayers, teamBPlayers]);

  const playersByPosition = useMemo(() => {
    const grouped = {};
    POSITIONS.forEach(pos => {
      grouped[pos.id] = { teamA: [], teamB: [] };
    });
    allPlayers.forEach(player => {
      const pos = normalizePosition(player.position);
      if (pos && grouped[pos]) {
        if (player.teamId === teamA.id) {
          grouped[pos].teamA.push(player);
        } else {
          grouped[pos].teamB.push(player);
        }
      }
    });
    return grouped;
  }, [allPlayers, teamA]);

  const currentTeamAPlayers = useMemo(() => {
    return playersByPosition[selectedPosition]?.teamA || [];
  }, [playersByPosition, selectedPosition]);

  const currentTeamBPlayers = useMemo(() => {
    return playersByPosition[selectedPosition]?.teamB || [];
  }, [playersByPosition, selectedPosition]);

  const allPairings = useMemo(() => {
    return generateCrossTeamPairings(currentTeamAPlayers, currentTeamBPlayers);
  }, [currentTeamAPlayers, currentTeamBPlayers]);

  const positionResults = useMemo(() => {
    return comparisonData[selectedPosition] || { completed: [], skipped: [] };
  }, [comparisonData, selectedPosition]);

  const getPairKey = (pair) => {
    return pair.map(p => p.id).sort().join('-');
  };

  const pendingPairings = useMemo(() => {
    const completedSet = new Set(
      positionResults.completed.map(r => `${r.winnerId}-${r.loserId}`.split('-').sort().join('-'))
    );
    const skippedSet = new Set(
      positionResults.skipped.map(pair => getPairKey(pair))
    );
    return allPairings.filter(pair => {
      const key = getPairKey(pair);
      const isValid = pair[0]?.teamId !== pair[1]?.teamId && pair[0]?.id !== pair[1]?.id;
      return isValid && !completedSet.has(key) && !skippedSet.has(key);
    });
  }, [allPairings, positionResults]);

  const currentPair = useMemo(() => {
    return pendingPairings[currentPairIndex] || null;
  }, [pendingPairings, currentPairIndex]);

  const progress = useMemo(() => {
    const total = allPairings.length;
    const completed = positionResults.completed.length;
    return total > 0 ? Math.round((completed / total) * 100) : 0;
  }, [allPairings.length, positionResults.completed.length]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(comparisonData));
  }, [comparisonData]);

  useEffect(() => {
    setCurrentPairIndex(0);
  }, [selectedPosition]);

  const handleSelectWinner = useCallback((winner, loser) => {
    if (winner.teamId === loser.teamId) {
      console.error('Invalid comparison: same team players');
      return;
    }
    setComparisonData(prev => {
      const posData = prev[selectedPosition] || { completed: [], skipped: [] };
      return {
        ...prev,
        [selectedPosition]: {
          ...posData,
          completed: [...posData.completed, { 
            winnerId: winner.id, 
            loserId: loser.id, 
            winnerTeamId: winner.teamId,
            loserTeamId: loser.teamId,
            timestamp: Date.now() 
          }]
        }
      };
    });
    setCurrentPairIndex(prev => prev + 1);
  }, [selectedPosition]);

  const handleSkip = useCallback(() => {
    if (!currentPair) return;
    setComparisonData(prev => {
      const posData = prev[selectedPosition] || { completed: [], skipped: [] };
      return {
        ...prev,
        [selectedPosition]: {
          ...posData,
          skipped: [...posData.skipped, [currentPair[0].id, currentPair[1].id]]
        }
      };
    });
    setCurrentPairIndex(prev => prev + 1);
  }, [selectedPosition, currentPair]);

  const handleUndo = useCallback(() => {
    if (currentPairIndex > 0) {
      setCurrentPairIndex(prev => prev - 1);
    } else {
      const posData = comparisonData[selectedPosition];
      if (posData && posData.completed.length > 0) {
        setComparisonData(prev => ({
          ...prev,
          [selectedPosition]: {
            ...prev[selectedPosition],
            completed: prev[selectedPosition].completed.slice(0, -1)
          }
        }));
      }
    }
  }, [currentPairIndex, comparisonData, selectedPosition]);

  const handleResetPosition = useCallback(() => {
    if (window.confirm('Reset all comparisons for this position?')) {
      setComparisonData(prev => ({
        ...prev,
        [selectedPosition]: { completed: [], skipped: [] }
      }));
      setCurrentPairIndex(0);
    }
  }, [selectedPosition]);

  const getRankings = useCallback((positionId) => {
    const teamAPlayersPos = playersByPosition[positionId]?.teamA || [];
    const teamBPlayersPos = playersByPosition[positionId]?.teamB || [];
    const allPosPlayers = [...teamAPlayersPos, ...teamBPlayersPos];
    const results = comparisonData[positionId]?.completed || [];
    
    const playerStats = {};
    allPosPlayers.forEach(p => {
      playerStats[p.id] = {
        player: p,
        wins: 0,
        losses: 0,
        defeated: [],
        lostTo: []
      };
    });
    
    results.forEach(r => {
      if (playerStats[r.winnerId]) {
        playerStats[r.winnerId].wins++;
        playerStats[r.winnerId].defeated.push(r.loserId);
      }
      if (playerStats[r.loserId]) {
        playerStats[r.loserId].losses++;
        playerStats[r.loserId].lostTo.push(r.winnerId);
      }
    });
    
    return Object.values(playerStats).sort((a, b) => {
      if (b.wins !== a.wins) return b.wins - a.wins;
      return a.losses - b.losses;
    });
  }, [playersByPosition, comparisonData]);

  const getBestXI = useCallback(() => {
    const bestXI = {};
    POSITIONS.forEach(pos => {
      const rankings = getRankings(pos.id);
      if (rankings.length > 0) {
        bestXI[pos.id] = rankings[0].player;
      }
    });
    return bestXI;
  }, [getRankings]);

  const handleExportResults = useCallback(() => {
    const exportData = {
      timestamp: new Date().toISOString(),
      teamA: { id: teamA.id, name: teamA.name },
      teamB: { id: teamB.id, name: teamB.name },
      comparisonData,
      rankings: {},
      bestXI: getBestXI()
    };
    POSITIONS.forEach(pos => {
      exportData.rankings[pos.id] = getRankings(pos.id);
    });
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `player-comparison-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [teamA, teamB, comparisonData, getRankings, getBestXI]);

  return (
    <div className="player-comparison-container">
      <div className="comparison-header">
        <h2>⚔️ Head-to-Head Player Comparison</h2>
        <p className="comparison-subtitle">
          {teamA?.name} vs {teamB?.name} - Select the better player in each matchup
        </p>
      </div>

      <div className="position-tabs">
        {POSITIONS.map(pos => {
          const posCompleted = comparisonData[pos.id]?.completed?.length || 0;
          const posTotal = (playersByPosition[pos.id]?.teamA?.length || 0) * (playersByPosition[pos.id]?.teamB?.length || 0);
          const posProgress = posTotal > 0 ? Math.round((posCompleted / posTotal) * 100) : 0;
          return (
            <button
              key={pos.id}
              className={`position-tab ${selectedPosition === pos.id ? 'active' : ''}`}
              onClick={() => setSelectedPosition(pos.id)}
            >
              <span className="pos-code">{pos.id}</span>
              <span className="pos-name">{pos.name}</span>
              {posTotal > 0 && (
                <span className="pos-progress">{posProgress}%</span>
              )}
            </button>
          );
        })}
      </div>

      <div className="progress-bar-container">
        <div className="progress-bar">
          <div className="progress-fill" style={{ width: `${progress}%` }}></div>
        </div>
        <div className="progress-text">
          {positionResults.completed.length} / {allPairings.length} comparisons completed
        </div>
      </div>

      {currentPair && !showResults ? (
        <div className="comparison-arena">
          <div className="player-card team-a-card" onClick={() => handleSelectWinner(currentPair[0], currentPair[1])}>
            <div className="player-photo-container">
              <PlayerImage player={currentPair[0]} size={180} />
            </div>
            <div className="player-info">
              <h3>{currentPair[0].name}</h3>
              <div className="player-team">
                <img src={currentPair[0].teamCrest} alt="" className="team-crest-small" />
                {currentPair[0].teamName}
              </div>
              <p className="select-hint">Click to select this player</p>
            </div>
          </div>

          <div className="vs-divider">
            <div className="vs-text">VS</div>
          </div>

          <div className="player-card team-b-card" onClick={() => handleSelectWinner(currentPair[1], currentPair[0])}>
            <div className="player-photo-container">
              <PlayerImage player={currentPair[1]} size={180} />
            </div>
            <div className="player-info">
              <h3>{currentPair[1].name}</h3>
              <div className="player-team">
                <img src={currentPair[1].teamCrest} alt="" className="team-crest-small" />
                {currentPair[1].teamName}
              </div>
              <p className="select-hint">Click to select this player</p>
            </div>
          </div>
        </div>
      ) : !showResults ? (
        <div className="no-pairings-message">
          <h3>All comparisons completed for {POSITIONS.find(p => p.id === selectedPosition)?.name}!</h3>
          <p>Select another position or view results</p>
        </div>
      ) : null}

      <div className="action-buttons">
        <button className="action-btn" onClick={handleUndo} disabled={positionResults.completed.length === 0 && currentPairIndex === 0}>
          ← Undo Last
        </button>
        <button className="action-btn secondary" onClick={handleSkip} disabled={!currentPair}>
          Skip This Pair
        </button>
        <button className="action-btn danger" onClick={handleResetPosition}>
          Reset Position
        </button>
        <button className="action-btn" onClick={() => setShowResults(!showResults)}>
          {showResults ? 'Hide Results' : 'View Rankings'}
        </button>
        <button className="action-btn export-btn" onClick={handleExportResults}>
          📥 Export Results
        </button>
      </div>

      {showResults && (
        <div className="results-section">
          <h3>📊 Position Rankings - {POSITIONS.find(p => p.id === selectedPosition)?.name}</h3>
          <div className="rankings-grid">
            {getRankings(selectedPosition).map((stat, idx) => (
              <div key={stat.player.id} className={`ranking-card rank-${idx + 1}`}>
                <div className="rank-number">#{idx + 1}</div>
                <div className="rank-player">
                  <PlayerImage player={stat.player} size={60} />
                  <div className="rank-player-info">
                    <h4>{stat.player.name}</h4>
                    <span className="rank-team">{stat.player.teamName}</span>
                  </div>
                </div>
                <div className="rank-stats">
                  <span className="wins">{stat.wins}W</span>
                  <span className="losses">{stat.losses}L</span>
                </div>
              </div>
            ))}
          </div>

          <h3>🏆 Best XI Based On Your Selections</h3>
          <div className="best-xi-grid">
            {POSITIONS.map(pos => {
              const best = getBestXI()[pos.id];
              return best ? (
                <div key={pos.id} className="best-xi-slot">
                  <span className="pos-label">{pos.id}</span>
                  <PlayerImage player={best} size={50} />
                  <span className="best-player-name">{best.name}</span>
                </div>
              ) : null;
            })}
          </div>
        </div>
      )}

      <div className="comparison-summary">
        <h4>Position Summary</h4>
        <div className="summary-stats">
          <div className="stat-item">
            <span className="stat-label">Team A Players:</span>
            <span className="stat-value">{currentTeamAPlayers.length}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Team B Players:</span>
            <span className="stat-value">{currentTeamBPlayers.length}</span>
          </div>
          <div className="stat-item">
            <span className="stat-label">Total Cross-Team Matchups:</span>
            <span className="stat-value">{allPairings.length}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PlayerComparison;