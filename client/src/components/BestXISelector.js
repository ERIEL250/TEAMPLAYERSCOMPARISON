import React, { useState, useMemo, useCallback, useEffect } from 'react';
import { useAppContext } from '../contexts/AppContext';
import TeamCrest from './TeamCrest';
import PlayerImage from './PlayerImage';
import { getAvailableFormations, getFormation } from '../utils/formations';
import './BestXISelector.css';

const STORAGE_KEY = 'best-xi-lineup';

const BestXISelector = () => {
  const { state, dispatch } = useAppContext();
  const { teamA, teamB, teamAPlayers, teamBPlayers } = state;
  
  const [selectedFormation, setSelectedFormation] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const formation = parsed.formation;
        if (typeof formation === 'string') return formation;
        if (formation && typeof formation.value === 'string') return formation.value;
      }
    } catch (e) { console.error('Error loading saved lineup:', e); }
    return '4-3-3';
  }); 
  
  const [bestXIPlayers, setBestXIPlayers] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved).startingPlayers || [];
    } catch (e) { console.error('Error loading saved lineup:', e); }
    return [];
  });
  
  const [substitutePlayers, setSubstitutePlayers] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved).substitutePlayers || [];
    } catch (e) { console.error('Error loading saved lineup:', e); }
    return [];
  });
  
  const [showOnlyAvailable, setShowOnlyAvailable] = useState(true);
  const [draggedItem, setDraggedItem] = useState(null);
  const [hoverSlot, setHoverSlot] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        formation: typeof selectedFormation === 'string' ? selectedFormation : '4-3-3',
        startingPlayers: bestXIPlayers,
        substitutePlayers,
        savedAt: new Date().toISOString(),
      }));
    } catch (e) { console.error('Error saving lineup:', e); }
  }, [selectedFormation, bestXIPlayers, substitutePlayers]);

  const allPlayers = useMemo(() => [
    ...teamAPlayers.map(p => ({ ...p, teamId: teamA.id, teamName: teamA.name, teamCrest: teamA.crest })),
    ...teamBPlayers.map(p => ({ ...p, teamId: teamB.id, teamName: teamB.name, teamCrest: teamB.crest })),
  ], [teamAPlayers, teamBPlayers, teamA, teamB]);

  const formationOptions = getAvailableFormations();
  const formations = formationOptions.map(f => f.value);
  const formationData = getFormation(selectedFormation);

  const selectedPlayerIds = useMemo(() => {
    const ids = new Set();
    bestXIPlayers.forEach(sp => { if (sp.player) ids.add(sp.player.id); });
    substitutePlayers.forEach(p => ids.add(p.id));
    return ids;
  }, [bestXIPlayers, substitutePlayers]);

  const availablePlayers = useMemo(() => 
    allPlayers.filter(p => !selectedPlayerIds.has(p.id)).sort((a, b) => {
      const posA = a.position || '', posB = b.position || '';
      const isSubA = posA.includes('Goalkeeper') || posA.includes('Back') || posA.includes('Defender') || posA.includes('Midfielder') || posA.includes('Forward') || posA.includes('Striker');
      const isSubB = posB.includes('Goalkeeper') || posB.includes('Back') || posB.includes('Defender') || posB.includes('Midfielder') || posB.includes('Forward') || posB.includes('Striker');
      return isSubA && !isSubB ? -1 : !isSubA && isSubB ? 1 : 0;
    }), [allPlayers, selectedPlayerIds]);

  const groupedAvailablePlayers = useMemo(() => {
    const groups = { GK: [], DEF: [], MID: [], FWD: [] };
    availablePlayers.forEach(player => {
      const pos = player.position || 'Unknown';
      if (pos.includes('Goalkeeper') || pos === 'GK') groups.GK.push(player);
      else if (pos.includes('Back') || pos.includes('Defender') || pos === 'DEF') groups.DEF.push(player);
      else if (pos.includes('Midfielder') || pos === 'MID') groups.MID.push(player);
      else if (pos.includes('Forward') || pos.includes('Striker') || pos === 'FWD') groups.FWD.push(player);
      else groups.DEF.push(player);
    });
    return groups;
  }, [availablePlayers]);

  const addToPitch = useCallback((player, slotId) => {
    setBestXIPlayers(prev => {
      const existing = prev.find(sp => sp.positionId === slotId);
      return existing 
        ? prev.map(sp => sp.positionId === slotId ? { ...sp, player } : sp)
        : [...prev, { positionId: slotId, player }];
    });
  }, []);

  const removeFromPitch = useCallback((slotId) => {
    setBestXIPlayers(prev => prev.filter(sp => sp.positionId !== slotId));
  }, []);

  const addSub = useCallback(player => setSubstitutePlayers(prev => [...prev, player]), []);
  const removeSub = useCallback(id => setSubstitutePlayers(prev => prev.filter(p => p.id !== id)), []);
  const clearAll = useCallback(() => { setBestXIPlayers([]); setSubstitutePlayers([]); }, []);

  const onDragStart = useCallback((e, type, player, slotId = null) => { console.log('DRAG START', {type, player, slotId}); e.dataTransfer.effectAllowed = 'move'; const item = { type, player, slotId }; e.dataTransfer.setData('text/plain', JSON.stringify(item)); setDraggedItem(item); }, []);

  const onDragEnd = useCallback(() => { setDraggedItem(null); setHoverSlot(null); }, []);

  const onDragOver = useCallback((e, slotId) => {
    e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect = 'move'; setHoverSlot(slotId);
  }, []);

  const onDragLeave = useCallback(() => setHoverSlot(null), []);

  const onDragEnter = useCallback((e, slotId) => {
    e.preventDefault();
    e.stopPropagation();
    setHoverSlot(slotId);
  }, []);

  const onDrop = useCallback((e, targetSlotId) => {
    e.preventDefault();
    e.stopPropagation();
    
    try {
      const data = e.dataTransfer.getData('text/plain');
      const item = data ? JSON.parse(data) : draggedItem;
      if (!item) return;

      if (item.type === 'pitch') {
        const sourceSlotId = item.slotId;
        if (sourceSlotId === targetSlotId) return;
        
        setBestXIPlayers(prev => {
          const source = prev.find(sp => sp.positionId === sourceSlotId);
          const target = prev.find(sp => sp.positionId === targetSlotId);
          const newPlayers = prev.filter(sp => sp.positionId !== sourceSlotId && sp.positionId !== targetSlotId);
          if (target) newPlayers.push({ positionId: sourceSlotId, player: target.player });
          if (source) newPlayers.push({ positionId: targetSlotId, player: source.player });
          return newPlayers;
        });
      } else if (item.type === 'available' || item.type === 'substitute') {
        addToPitch(item.player, targetSlotId);
        if (item.type === 'substitute') removeSub(item.player.id);
      }
    } catch (err) { console.error('Drop failed:', err); }
    
    onDragEnd();
  }, [draggedItem, addToPitch, removeSub, onDragEnd]);

  const saveLineup = useCallback(() => {
    dispatch({ type: 'SET_BEST_XI_LINEUP', payload: {
      formation: selectedFormation, startingPlayers: bestXIPlayers, substitutePlayers, fromTeams: [teamA.id, teamB.id]
    }});
    alert('Best XI saved!');
  }, [bestXIPlayers, substitutePlayers, selectedFormation, teamA, teamB, dispatch]);

  const startingCount = bestXIPlayers.filter(sp => sp.player).length;
  const isComplete = startingCount === 11;

  return (
    <div className="best-xi-selector">
      <div className="best-xi-header">
        <h2>?? Build Best XI from Both Teams</h2>
        <p>Select the best players from both teams to form your ultimate dream team</p>
        <div className="team-crests">
          <TeamCrest team={teamA} size={60} />
          <span className="vs">VS</span>
          <TeamCrest team={teamB} size={60} />
        </div>
      </div>

      <div className="best-xi-content-wrapper">
        <div className="best-xi-left-column">
          <div className="best-xi-pitch">
            <h3>Best XI Pitch ({startingCount}/11 players)</h3>
            <div className="pitch-center-circle"></div>
            <div className="pitch-center-dot"></div>
            <div className="pitch-penalty-area-top"></div>
            <div className="pitch-penalty-area-bottom"></div>
            <div className="pitch-goal-area-top"></div>
            <div className="pitch-goal-area-bottom"></div>
            <div className="pitch-slots">
              {formationData.positions.map(slot => {
                const assigned = bestXIPlayers.find(sp => sp.positionId === slot.id)?.player;
                return (
                  <div
                    key={slot.id}
                    className={`pitch-slot ${assigned ? 'filled' : 'empty'} ${hoverSlot === slot.id ? 'drag-over' : ''}`}
                    style={{ left: `${slot.x}%`, top: `${slot.y}%` }}
                    onDragOver={(e) => onDragOver(e, slot.id)} onDragEnter={(e) => onDragEnter(e, slot.id)} onDragLeave={onDragLeave} onDrop={(e) => onDrop(e, slot.id)}
                  >
                    {assigned ? (
                      <div 
                        className={`slot-player ${draggedItem?.player?.id === assigned.id ? 'dragging' : ''}`}
                        draggable
                        onDragStart={(e) => onDragStart(e, 'pitch', assigned, slot.id)}
                        onDragEnd={onDragEnd}
                      >
                        <PlayerImage player={assigned} size={50} manualUploadEnabled={true} />
                        <span className="slot-player-name">{assigned.name}</span>
                        <button className="remove-player-btn" onClick={() => removeFromPitch(slot.id)}>?</button>
                      </div>
                    ) : (
                      <div className="slot-empty">
                        <span>{slot.name}</span>
                        <p>Drag a player here</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="best-xi-right-column">
          <div className="formation-selector">
            <label>Choose Formation:</label>
            <select value={selectedFormation} onChange={(e) => setSelectedFormation(e.target.value)}>
              {formations.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
            <button className="clear-lineup-btn" onClick={clearAll}>??? Clear Saved Lineup</button>
          </div>

          <div className="substitutes-section">
            <h3>?? Substitutes ({substitutePlayers.length})</h3>
            <div className="substitutes-grid">
              {substitutePlayers.map(player => (
                <div 
                  key={player.id}
                  className={`substitute-card ${draggedItem?.player?.id === player.id ? 'dragging' : ''}`}
                  draggable
                  onDragStart={(e) => onDragStart(e, 'substitute', player)}
                  onDragEnd={onDragEnd}
                >
                  <PlayerImage player={player} size={40} manualUploadEnabled={true} />
                  <div className="substitute-info">
                    <span className="substitute-name">{player.name}</span>
                    <span className="substitute-position">{player.position}</span>
                  </div>
                  <button className="substitute-remove-btn" onClick={() => removeSub(player.id)}>?</button>
                </div>
              ))}
            </div>
          </div>

          <div className="available-players-section">
            <div className="section-header">
              <h3>Available Players ({availablePlayers.length})</h3>
              <label className="toggle-label">
                <input type="checkbox" checked={showOnlyAvailable} onChange={(e) => setShowOnlyAvailable(e.target.checked)} />
                Show only available positions
              </label>
            </div>

            <div className="players-grid">
              {Object.entries(groupedAvailablePlayers).map(([pos, players]) => (
                <div key={pos} className="position-group">
                  <h4>{pos} ({players.length})</h4>
                  <div className="players-list">
                    {players.map(player => (
                      <div 
                        key={player.id}
                        className={`player-card-small ${draggedItem?.player?.id === player.id ? 'dragging' : ''}`}
                        draggable
                        onDragStart={(e) => onDragStart(e, 'available', player)}
                        onDragEnd={onDragEnd}
                      >
                        <PlayerImage player={player} size={40} manualUploadEnabled={true} />
                        <div className="player-info-small">
                          <span className="player-name-small">{player.name}</span>
                          <span className="player-team-small">{player.teamName}</span>
                        </div>
                        <button className="add-to-bestxi-btn" onClick={() => {
                          const empty = formationData.positions.find(s => !bestXIPlayers.some(sp => sp.positionId === s.id));
                          if (empty) addToPitch(player, empty.id);
                        }}>+ Start</button>
                        <button className="add-substitute-btn" onClick={() => addSub(player)}>+ Sub</button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="action-buttons">
            <button className="clear-btn" onClick={clearAll}>Clear All</button>
            <button className="save-btn" onClick={saveLineup} disabled={!isComplete}>Save Best XI</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BestXISelector;
