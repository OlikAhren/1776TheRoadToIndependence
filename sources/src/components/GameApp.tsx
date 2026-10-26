import React from 'react'
import ColonyMap from './ColonyMap'
import DelegatePanel from './DelegatePanel'
import ResourceHUD from './ResourceHUD'

const GameApp: React.FC = () => {
  
  return (
    <div style={{ fontFamily: 'Georgia, serif', maxWidth: '1200px', margin: '0 auto', padding: '20px' }}>
      {/* Header */}
      <header style={{ textAlign: 'center', marginBottom: '30px' }}>
        <h1 style={{ fontSize: '28px', fontWeight: 'bold', color: '#2C1B18', margin: '0' }}>1776: The Road To Independence</h1>
        <p style={{ fontSize: '14px', opacity: 0.7, marginTop: '5px' }}>Manage colonial support through strategic correspondence and private meetings</p>
      </header>

      {/* Resource HUD */}
      <ResourceHUD />

      {/* Main Game Area */}
      <main style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
        <div style={{ flex: '2', minWidth: '500px' }}>
          <ColonyMap />
        </div>
        <div style={{ flex: '1', minWidth: '300px' }}>
          <DelegatePanel />
        </div>
      </main>
    </div>
  )
}

export default GameApp
