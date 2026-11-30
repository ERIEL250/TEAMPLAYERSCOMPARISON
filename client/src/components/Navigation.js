import React from 'react';
import { useAppContext } from '../contexts/AppContext';
import TeamCrest from './TeamCrest';
import './Navigation.css';

const Navigation = () => {
  const { state, dispatch } = useAppContext();
  const { appMode, teamA, teamB, teamALineup, teamBLineup } = state;

  const getNavIcon = (item) => {
    if (item.id === 'building-team-a' && teamA) {
      return <TeamCrest team={teamA} size={32} />;
    }
    if (item.id === 'building-team-b' && teamB) {
      return <TeamCrest team={teamB} size={32} />;
    }
    return <span className="nav-icon">{item.icon}</span>;
  };

  const navItems = [
    {
      id: 'selection',
      label: 'Team Selection',
      icon: '⚽',
      description: 'Select competition and teams',
      enabled: true,
    },
    {
      id: 'building-team-a',
      label: teamA ? `${teamA.name} Lineup` : 'Build Team A',
      icon: '🔵',
      description: teamA ? `Create lineup for ${teamA.name}` : 'Create lineup for Team A',
      enabled: !!teamA,
    },
    {
      id: 'building-team-b',
      label: teamB ? `${teamB.name} Lineup` : 'Build Team B',
      icon: '🔴',
      description: teamB ? `Create lineup for ${teamB.name}` : 'Create lineup for Team B',
      enabled: !!teamB,
    },
    {
      id: 'comparing',
      label: 'Compare Lineups',
      icon: '📊',
      description: 'Compare both teams',
      enabled: !!teamALineup && !!teamBLineup,
    },
    {
      id: 'building-best-xi',
      label: 'Best XI',
      icon: '🏆',
      description: 'Build combined best team',
      enabled: !!teamA && !!teamB,
    },
    {
      id: 'player-comparison',
      label: 'Head-to-Head',
      icon: '⚔️',
      description: 'Compare players position by position',
      enabled: !!teamA && !!teamB,
    },
  ];

  const handleNavClick = (itemId) => {
    const item = navItems.find((i) => i.id === itemId);
    if (item && item.enabled) {
      dispatch({ type: 'SET_APP_MODE', payload: itemId });
    }
  };

  return (
    <nav className="navigation">
      <div className="navigation-container">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={`nav-item ${appMode === item.id ? 'active' : ''} ${!item.enabled ? 'disabled' : ''}`}
            onClick={() => handleNavClick(item.id)}
            disabled={!item.enabled}
            title={item.description}
          >
            {getNavIcon(item)}
            <span className="nav-label">{item.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
};

export default Navigation;