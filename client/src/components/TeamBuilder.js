import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { getAvailableFormations, getFormation } from '../utils/formations';
import FootballPitch from './FootballPitch';
import PlayerImage from './PlayerImage';
import TeamCrest from './TeamCrest';

import './TeamBuilder.css';

const TeamBuilder = ({
  team,
  allPlayers,
  onSave,
  onCancel,
  savedLineup = null,
}) => {
  const [activeTab, setActiveTab] = useState('available');
  const [selectedFormation, setSelectedFormation] = useState('4-3-3');
  const [startingPlayers, setStartingPlayers] = useState([]);
  const [substitutePlayers, setSubstitutePlayers] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [draggedPlayer, setDraggedPlayer] = useState(null);
  const [dragOverSlot, setDragOverSlot] = useState(null);
  const [focusedIndex, setFocusedIndex] = useState(-1);
  const isEditable = true;
  const listRef = useRef(null);

  const formations = getAvailableFormations();
  const formationData = getFormation(selectedFormation);

  useEffect(() => {
    if (savedLineup) {
      setSelectedFormation(savedLineup.formation || '4-3-3');
      setStartingPlayers(savedLineup.startingPlayers || []);
      setSubstitutePlayers(savedLineup.substitutePlayers || []);
    }
  }, [savedLineup]);

  const selectedPlayerIds = useMemo(() => {
    const ids = new Set();
    startingPlayers.forEach((sp) => {
      if (sp.player) ids.add(sp.player.id);
    });
    substitutePlayers.forEach((sp) => ids.add(sp.id));
    return ids;
  }, [startingPlayers, substitutePlayers]);

  const availablePlayers = useMemo(() => {
    const filtered = allPlayers.filter(
      (player) =>
        !selectedPlayerIds.has(player.id) &&
        player.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
    
    return filtered.sort((a, b) => {
      const posA = a.position || '';
      const posB = b.position || '';
      const isSubCandidateA = posA.includes('Goalkeeper') || posA.includes('Back') || posA.includes('Defender') || posA.includes('Midfielder') || posA.includes('Forward') || posA.includes('Striker');
      const isSubCandidateB = posB.includes('Goalkeeper') || posB.includes('Back') || posB.includes('Defender') || posB.includes('Midfielder') || posB.includes('Forward') || posB.includes('Striker');
      if (isSubCandidateA && !isSubCandidateB) return -1;
      if (!isSubCandidateA && isSubCandidateB) return 1;
      return 0;
    });
  }, [allPlayers, selectedPlayerIds, searchQuery]);

  const startingCount = startingPlayers.filter((sp) => sp.player).length;
  const substituteCount = substitutePlayers.length;
  
  
  const isLineupComplete = startingCount === 11;

  const handleDragStart = useCallback(
    (player, sourceType, sourceIndex) => {
      let sourcePositionId = null;
      if (sourceType === 'starting' && startingPlayers[sourceIndex]) {
        sourcePositionId = startingPlayers[sourceIndex].positionId;
      }
      setDraggedPlayer({ player, sourceType, sourceIndex, sourcePositionId });
    },
    [startingPlayers]
  );

  const handleDragEnd = useCallback(() => {
    setDraggedPlayer(null);
    setDragOverSlot(null);
  }, []);

  const handleDragOver = useCallback((e, targetSlot) => {
    e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect = 'move'; setDragOverSlot(targetSlot);
  }, []);

  const handleDragEnter = useCallback((e, targetSlot) => { e.preventDefault(); e.stopPropagation(); setDragOverSlot(targetSlot); }, []); const handleDragLeave = useCallback(() => { setDragOverSlot(null); }, []);

  const handleDrop = useCallback(
    (targetSlot) => {
      if (!draggedPlayer) return;

      const { player, sourceType, sourceIndex } = draggedPlayer;

      const isStartingTarget = !targetSlot.startsWith('sub-');
      let isOccupied = false;
      let existingPlayer = null;

      if (isStartingTarget) {
        const existing = startingPlayers.find(
          (sp) => sp.positionId === targetSlot
        );
        if (existing?.player) {
          isOccupied = true;
          existingPlayer = existing.player;
        }
      } else {
        if (substitutePlayers[targetSlot.split('-')[1]]) {
          isOccupied = true;
          existingPlayer = substitutePlayers[targetSlot.split('-')[1]];
        }
      }

      if (isOccupied && sourceType !== 'starting' && sourceType !== 'substitute') {
        return;
      }

      if (sourceType === 'available') {
        if (isStartingTarget) {
          setStartingPlayers((prev) => {
            const newPlayers = prev.filter((sp) => sp.positionId !== targetSlot);
            return [...newPlayers, { positionId: targetSlot, player }];
          });
        } else {
          const subIndex = parseInt(targetSlot.split('-')[1]);
          setSubstitutePlayers((prev) => {
            const newSubs = [...prev];
            newSubs[subIndex] = player;
            return newSubs;
          });
        }
      } else if (sourceType === 'starting') {
        const sourceSlotId = draggedPlayer.sourcePositionId;
        if (isStartingTarget) {
          setStartingPlayers((prev) => {
            const newPlayers = prev.filter(
              (sp) => sp.positionId !== sourceSlotId && sp.positionId !== targetSlot
            );
            if (existingPlayer) {
              newPlayers.push({ positionId: sourceSlotId, player: existingPlayer });
            }
            newPlayers.push({ positionId: targetSlot, player });
            return newPlayers;
          });
        } else {
          setStartingPlayers((prev) => prev.filter((sp) => sp.positionId !== sourceSlotId));
          const subIndex = parseInt(targetSlot.split('-')[1]);
          setSubstitutePlayers((prev) => {
            const newSubs = [...prev];
            if (existingPlayer) {
              setStartingPlayers((prev) => [...prev, { positionId: sourceSlotId, player: existingPlayer }]);
            }
            newSubs[subIndex] = player;
            return newSubs;
          });
        }
      } else if (sourceType === 'substitute') {
        const sourceSubIndex = sourceIndex;
        if (isStartingTarget) {
          setSubstitutePlayers((prev) => prev.filter((_, i) => i !== sourceSubIndex));
          setStartingPlayers((prev) => {
            const newPlayers = prev.filter((sp) => sp.positionId !== targetSlot);
            if (existingPlayer) {
              setSubstitutePlayers((prev) => {
                const newSubs = [...prev];
                newSubs.push(existingPlayer);
                return newSubs;
              });
            }
            return [...newPlayers, { positionId: targetSlot, player }];
          });
        } else {
          const targetSubIndex = parseInt(targetSlot.split('-')[1]);
          setSubstitutePlayers((prev) => {
            const newSubs = [...prev];
            newSubs[sourceSubIndex] = newSubs[targetSubIndex];
            newSubs[targetSubIndex] = player;
            return newSubs;
          });
        }
      }

      handleDragEnd();
    },
    [draggedPlayer, startingPlayers, substitutePlayers, handleDragEnd]
  );

  const handlePlayerCardClick = useCallback(
    (player) => {
      if (selectedSlot) {
        if (selectedSlot.startsWith('sub-')) {
          const subIndex = parseInt(selectedSlot.split('-')[1]);
          setSubstitutePlayers((prev) => {
            const newSubs = [...prev];
            newSubs[subIndex] = player;
            return newSubs;
          });
        } else {
          setStartingPlayers((prev) => {
            const newPlayers = prev.filter((sp) => sp.positionId !== selectedSlot);
            return [...newPlayers, { positionId: selectedSlot, player }];
          });
        }
        setSelectedSlot(null);
      } else {
        setSelectedPlayer(player);
      }
    },
    [selectedSlot]
  );

  const addPlayerToSlot = useCallback(
    (player, slotId) => {
      if (slotId.startsWith('sub-')) {
        const subIndex = parseInt(slotId.split('-')[1]);
        setSubstitutePlayers((prev) => {
          const newSubs = [...prev];
          newSubs[subIndex] = player;
          return newSubs;
        });
      } else {
        setStartingPlayers((prev) => {
          const newPlayers = prev.filter((sp) => sp.positionId !== slotId);
          return [...newPlayers, { positionId: slotId, player }];
        });
      }
    },
    []
  );

  const removePlayerFromSlot = useCallback(
    (slotId) => {
      setStartingPlayers((prev) => prev.filter((sp) => sp.positionId !== slotId));
    },
    []
  );

  const removeSubstitute = useCallback(
    (index) => {
      setSubstitutePlayers((prev) => prev.filter((_, i) => i !== index));
    },
    []
  );

  const handleKeyDown = useCallback(
    (e) => {
      if (activeTab === 'available') {
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          setFocusedIndex((prev) => Math.min(prev + 1, availablePlayers.length - 1));
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          setFocusedIndex((prev) => Math.max(prev - 1, 0));
        } else if (e.key === 'Enter' && focusedIndex >= 0 && availablePlayers[focusedIndex]) {
          e.preventDefault();
          handlePlayerCardClick(availablePlayers[focusedIndex]);
        } else if (e.key === 'ArrowRight' && selectedPlayer) {
          e.preventDefault();
          if (!selectedSlot) {
            const emptySlot = formationData.positions.find(
              (slot) => !startingPlayers.some((sp) => sp.positionId === slot.id)
            );
            if (emptySlot) {
              addPlayerToSlot(selectedPlayer, emptySlot.id);
              setSelectedPlayer(null);
            }
          }
        }
      }
    },
    [activeTab, availablePlayers, focusedIndex, selectedPlayer, selectedSlot, startingPlayers, formationData, handlePlayerCardClick, addPlayerToSlot]
  );

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  useEffect(() => {
    if (listRef.current && focusedIndex >= 0) {
      const items = listRef.current.querySelectorAll('.available-player-card');
      if (items[focusedIndex]) {
        items[focusedIndex].scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }
  }, [focusedIndex]);

  const handleSave = useCallback(() => {
    const lineup = {
      formation: selectedFormation,
      startingPlayers,
      substitutePlayers,
    };
    onSave(lineup);
  }, [selectedFormation, startingPlayers, substitutePlayers, onSave]);

  return (
    <div className="team-builder-container">
      <div className="team-builder-header">
        <h2>⚽ Build {team?.name || 'Team'} Lineup</h2>
        <p>Select your starting XI and substitutes</p>
        {team && <TeamCrest team={team} size={80} />}
      </div>

      <div className="team-builder-content">
        <div className="left-panel">
          <div className="pitch-section">
            <FootballPitch teamId={team?.id} formation={selectedFormation} startingPlayers={startingPlayers} substitutes={substitutePlayers} isEditable={isEditable} onPlayerSelect={(slotId, player) => { setSelectedSlot(slotId); setActiveTab("available"); }} onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop} dragOverSlot={dragOverSlot} selectedSlot={selectedSlot} onPlayerDragStart={handleDragStart} onPlayerDragEnd={handleDragEnd} />
          </div>

          <div className="substitutes-section-fixed">
            <h3>🔄 Substitutes ({substitutePlayers.length}/5)</h3>
            <div className="substitutes-grid-fixed">
              {Array(5)
                .fill(null)
                .map((_, index) => {
                  const subPlayer = substitutePlayers[index];
                  const slotId = `sub-${index}`;
                  const isDragOver = dragOverSlot === slotId;
                  return (
                    <div
                      key={slotId}
className={`substitute-card-fixed ${subPlayer ? 'filled' : 'empty'} ${isDragOver ? 'drag-over' : ''} ${selectedSlot === slotId ? 'selected' : ''}`} onClick={() => { setSelectedSlot(slotId); setActiveTab("available"); }} onDragOver={(e) => handleDragOver(e, slotId)} onDragEnter={(e) => handleDragEnter(e, slotId)} onDragLeave={handleDragLeave}
                      onDrop={(e) => { e.preventDefault(); e.stopPropagation(); handleDrop(e, slotId); }}
                    >
                      {subPlayer ? (
                        <div
                          className="substitute-content"
                          draggable={true}
                          onDragStart={(e) => {
                            e.dataTransfer.effectAllowed = 'move';
                            handleDragStart(subPlayer, 'substitute', index);
                          }}
                          onDragEnd={handleDragEnd}
                        >
                          <PlayerImage
                            player={subPlayer}
                            size={40}
                            manualUploadEnabled={isEditable}
                          />
                          <div className="substitute-info">
                            <span className="substitute-name">{subPlayer.name}</span>
                            <span className="substitute-position">{subPlayer.position}</span>
                          </div>
                          <div className="slot-action-buttons">
                            <button
                              className="slot-action-btn minus-btn"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeSubstitute(index);
                              }}
                            >
                              −
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="empty-slot-content">
                          <span className="empty-sub-text">Sub {index + 1}</span>
                          {selectedPlayer && (
                            <button
                              className="slot-action-btn plus-btn"
                              onClick={() => addPlayerToSlot(selectedPlayer, slotId)}
                            >
                              +
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>

          <div className="formation-selector">
            <label>Formation:</label>
            <select
              value={selectedFormation}
              onChange={(e) => setSelectedFormation(e.target.value)}
            >
              {formations.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="right-panel">
          <div className="players-panel">
            <div className="tab-header">
              <button
                className={`tab-btn ${activeTab === 'available' ? 'active' : ''}`}
                onClick={() => setActiveTab('available')}
              >
                Available Players ({availablePlayers.length})
              </button>
              <button
                className={`tab-btn ${activeTab === 'starting' ? 'active' : ''}`}
                onClick={() => setActiveTab('starting')}
              >
                Starting ({startingCount})
              </button>
              <button
                className={`tab-btn ${activeTab === 'substitutes' ? 'active' : ''}`}
                onClick={() => setActiveTab('substitutes')}
              >
                Subs ({substituteCount})
              </button>
            </div>

            <div className="tab-content" ref={listRef}>
              {selectedSlot && activeTab === 'available' && (
                <div className="selected-slot-info">
                  <p>
                    Select a player to assign to:{' '}
                    <strong>{selectedSlot}</strong>
                  </p>
                  <button
                    onClick={() => setSelectedSlot(null)}
                    className="cancel-selection-btn"
                  >
                    Cancel
                  </button>
                </div>
              )}

              {activeTab === 'available' && (
                <div className="available-players-list">
                  <input
                    type="text"
                    placeholder="Search players... (use ↑↓ to navigate, Enter to select, → to add)"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="player-search"
                  />
                  {availablePlayers.length === 0 ? (
                    <p className="no-players">
                      {selectedSlot
                        ? 'No available players to assign'
                        : 'All players have been selected'}
                    </p>
                  ) : (
                    availablePlayers.map((player, index) => (
                      <div
                        key={player.id}
                        className={`available-player-card ${selectedSlot ? 'selectable' : ''} ${selectedPlayer?.id === player.id ? 'selected' : ''} ${draggedPlayer?.player?.id === player.id ? 'dragging' : ''} ${focusedIndex === index ? 'focused' : ''}`}
                        draggable={true}
                        onDragStart={(e) => {
                          e.dataTransfer.effectAllowed = 'move';
                          handleDragStart(player, 'available', index);
                        }}
                        onDragEnd={handleDragEnd}
                        onClick={() => handlePlayerCardClick(player)}
                      >
                        <div className="player-image-container">
                          <PlayerImage
                            player={player}
                            size={40}
                            manualUploadEnabled={isEditable}
                          />
                        </div>
                        <div className="player-info">
                          <h4>{player.name}</h4>
                          <p>{player.position || 'Position unknown'}</p>
                        </div>
                        <div className="player-action-buttons">
                          <button
                            className="player-action-btn plus-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              const emptySlot = formationData.positions.find(
                                (slot) => !startingPlayers.some((sp) => sp.positionId === slot.id)
                              );
                              if (emptySlot) {
                                addPlayerToSlot(player, emptySlot.id);
                              }
                            }}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'starting' && (
                <div className="starting-players-list">
                  {formationData.positions.map((slot, index) => {
                    const assignedPlayer = startingPlayers.find(
                      (sp) => sp.positionId === slot.id
                    )?.player;
                    const sourceIndex = startingPlayers.findIndex(
                      (sp) => sp.positionId === slot.id
                    );
                    const isDragOver = dragOverSlot === slot.id;
                    return (
                      <div
                        key={slot.id}
                        className={`starting-player-row ${assignedPlayer ? 'filled' : 'empty'} ${isDragOver ? 'drag-over' : ''}`}
                        onDragOver={(e) => handleDragOver(e, slot.id)}
                        onDragLeave={handleDragLeave}
                        onDrop={(e) => { e.preventDefault(); e.stopPropagation(); handleDrop(e, slot.id); }}
                      >
                        <span className="slot-name">{slot.name}</span>
                        {assignedPlayer ? (
                          <div
                            className="draggable-player"
                            draggable={true}
                            onDragStart={(e) => {
                              e.dataTransfer.effectAllowed = 'move';
                              handleDragStart(
                                assignedPlayer,
                                'starting',
                                sourceIndex
                              );
                            }}
                            onDragEnd={handleDragEnd}
                          >
                            <div className="player-image-container">
                              <PlayerImage
                                player={assignedPlayer}
                                size={36}
                                manualUploadEnabled={isEditable}
                              />
                            </div>
                            <div className="assigned-player-info">
                              <h4>{assignedPlayer.name}</h4>
                              <p>{assignedPlayer.position}</p>
                            </div>
                            <div className="slot-action-buttons">
                              <button
                                className="slot-action-btn minus-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  removePlayerFromSlot(slot.id);
                                }}
                              >
                                −
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="empty-slot-content">
                            <span className="empty-slot-text">
                              Drop player here
                            </span>
                            {selectedPlayer && (
                              <button
                                className="slot-action-btn plus-btn"
                                onClick={() => addPlayerToSlot(selectedPlayer, slot.id)}
                              >
                                +
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {activeTab === 'substitutes' && (
                <div className="substitutes-list">
                  {Array(5)
                    .fill(null)
                    .map((_, index) => {
                      const subPlayer = substitutePlayers[index];
                      const slotId = `sub-${index}`;
                      const isDragOver = dragOverSlot === slotId;
                      return (
                        <div
                          key={slotId}
                          className={`substitute-row ${subPlayer ? 'filled' : 'empty'} ${isDragOver ? 'drag-over' : ''}`}
                          onDragOver={(e) => handleDragOver(e, slotId)} onDragEnter={(e) => handleDragEnter(e, slotId)} onDragLeave={handleDragLeave}
                          onDrop={(e) => { e.preventDefault(); e.stopPropagation(); handleDrop(e, slotId); }}
                        >
                          <span className="slot-number">Sub {index + 1}</span>
                          {subPlayer ? (
                            <div
                              className="draggable-player"
                              draggable={true}
                              onDragStart={(e) => {
                                e.dataTransfer.effectAllowed = 'move';
                                handleDragStart(subPlayer, 'substitute', index);
                              }}
                              onDragEnd={handleDragEnd}
                            >
                              <div className="player-image-container">
                                <PlayerImage
                                  player={subPlayer}
                                  size={36}
                                  manualUploadEnabled={isEditable}
                                />
                              </div>
                              <div className="sub-player-info">
                                <h4>{subPlayer.name}</h4>
                                <p>{subPlayer.position}</p>
                              </div>
                              <div className="slot-action-buttons">
                                <button
                                  className="slot-action-btn minus-btn"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    removeSubstitute(index);
                                  }}
                                >
                                  −
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div className="empty-slot-content">
                              <span className="empty-slot-text">
                                Drop player here
                              </span>
                              {selectedPlayer && (
                                <button
                                  className="slot-action-btn plus-btn"
                                  onClick={() => addPlayerToSlot(selectedPlayer, slotId)}
                                >
                                  +
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                </div>
              )}
            </div>
          </div>

          <div className="action-buttons">
            <button className="action-btn" onClick={onCancel}>
              Cancel
            </button>
            <button
              className="action-btn primary"
              onClick={handleSave}
              disabled={!isLineupComplete}
            >
              Save Lineup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TeamBuilder;
