import React from 'react'
import { useGameStore } from '../store/GameStore'
import type { Delegate } from '../types/game'

const DelegatePanel: React.FC = () => {
  const { delegates, resources, getDelegateForColony, sendCorrespondence, meetPrivately, selectedColonyId, currentColony, colonies } = useGameStore()
  const [selectedDelegate, setSelectedDelegate] = React.useState<string | null>(null)

  // Get profile style based on delegate profile
  const getProfileStyle = (profile: string): string => {
    switch(profile.toLowerCase()) {
      case 'principle driven': return '#2E5A27' // Dark Green
      case 'pragmatic': return '#1C2E4A' // Navy Blue
      case 'conservative': return '#8B4513' // Brown
      case 'moderate': return '#558B2F' // Medium Green
      case 'social influencer': return '#DC143C' // Crimson
      case 'constituency first': return '#FF8C00' // Dark Orange
      default: return '#888'
    }
  }

  // Get delegates for currently selected colony (or all if none selected)
  const colonyDelegates = selectedColonyId
    ? getDelegateForColony(colonies.find(c => c.id === selectedColonyId)?.name || '')
    : []

  // Get current colony name for header
  const currentColonyName = colonies.find(c => c.id === selectedColonyId)?.name || 'Delegates'

  if (!selectedDelegate) {
    return (
      <div className="delegate-list">
        <h2>{currentColonyName} Delegates</h2>
        <p style={{ fontSize: '13px', marginBottom: '15px', opacity: 0.7 }}>
          {selectedColonyId
            ? `Click a delegate from ${colonies.find(c => c.id === selectedColonyId)?.name || ''}`
            : 'Please select a colony from the map to view its delegates'}
        </p>

        {colonyDelegates.length === 0 && (
          <p style={{ fontSize: '12px', color: '#666', fontStyle: 'italic', marginBottom: '10px' }}>
            Select a colony on the map to begin!
          </p>
        )}

        <div style={{ maxHeight: '400px', overflowY: 'auto' }}>
          {colonyDelegates.map((delegate: Delegate) => (
            <div
              key={delegate.id}
              onClick={() => setSelectedDelegate(delegate.id)}
              style={{
                padding: '15px',
                background: selectedDelegate === delegate.id ? '#D4AF37' : '#fff',
                borderLeft: `4px solid ${getProfileStyle(delegate.profile)}`,
                marginBottom: '10px',
                borderRadius: '5px',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                position: 'relative'
              }}
              onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.1)'}
              onMouseLeave={(e) => e.currentTarget.style.boxShadow = 'none'}
            >
              {/* Committee of Five Badge */}
              {delegate.committeeOfFive && (
                <div style={{
                  position: 'absolute',
                  top: '-8px',
                  right: '10px',
                  background: '#D4AF37',
                  color: '#2C1B18',
                  padding: '2px 8px',
                  borderRadius: '12px',
                  fontSize: '9px',
                  fontWeight: 'bold',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                }}>
                  ★ Committee of Five
                </div>
              )}

              <div style={{ fontWeight: 'bold', fontSize: '14px' }}>{delegate.name}</div>
              <div style={{ fontSize: '12px', opacity: 0.7 }}>{delegate.colony}</div>
              <div style={{ display: 'flex', gap: '15px', marginTop: '8px', fontSize: '11px' }}>
                <span style={{ color: getProfileStyle(delegate.profile), fontWeight: 'bold' }}>
                  {delegate.profile.replace(' ', '-')}
                </span>
                <span>Support: {delegate.supportLevel}%</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    )
  }

  // Show individual delegate detail view
  const delegate = delegates.find(d => d.id === selectedDelegate)
  if (!delegate) return null

  const isCommitteeOfFive = delegate.committeeOfFive || false

  return (
    <div className="delegate-detail">
      <button
        onClick={() => setSelectedDelegate(null)}
        style={{
          background: 'none',
          border: 'none',
          color: '#2C1B18',
          cursor: 'pointer',
          fontSize: '13px',
          marginBottom: '15px',
          textAlign: 'left',
          padding: 0,
          fontWeight: 'bold'
        }}
      >
        ← Back to delegates
      </button>

      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
        <h2 style={{ margin: 0 }}>{delegate.name}</h2>
        {isCommitteeOfFive && (
          <div style={{
            background: '#D4AF37',
            color: '#2C1B18',
            padding: '3px 10px',
            borderRadius: '12px',
            fontSize: '11px',
            fontWeight: 'bold',
            boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
          }}>
            ★ Committee of Five Member
          </div>
        )}
      </div>

      <p style={{ opacity: 0.7, marginBottom: '20px', fontSize: '13px' }}>{delegate.colony} Delegate</p>

      {/* Support Level Meter */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px', fontSize: '12px' }}>
          <span>Support for Independence</span>
          <span style={{ fontWeight: 'bold', color: getProfileStyle(delegate.profile) }}>{delegate.supportLevel}%</span>
        </div>
        <div style={{
          height: '12px',
          background: '#ddd',
          borderRadius: '6px',
          overflow: 'hidden'
        }}>
          <div style={{
            width: `${delegate.supportLevel}%`,
            height: '100%',
            background: delegate.supportLevel >= 80 ? '#2E5A27' : delegate.supportLevel >= 60 ? '#558B2F' : delegate.supportLevel >= 40 ? '#D4AF37' : '#8B2C2C',
            transition: 'width 0.3s ease',
            borderRadius: '6px'
          }} />
        </div>
      </div>

      {/* Profile */}
      <div style={{ marginBottom: '20px' }}>
        <div style={{ fontSize: '13px', fontWeight: 'bold', marginBottom: '5px' }}>Profile: {delegate.profile}</div>
        <div style={{ fontSize: '12px', opacity: 0.9, lineHeight: '1.5' }}>
          {delegate.overview}
        </div>
      </div>

      {/* Action Buttons - Mail Correspondence & Meet Privately */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {/* Mail Correspondence Button */}
        {(() => {
          // Check if current location has a postal rider available
          const currentLocationHasRider = colonies.some(c => c.name === currentColony && c.postalRiders > 0)
          
          // Get the delegate's colony data
          const targetColony = colonies.find(c => c.name === delegate.colony)
          const hasSufficientSubsidy = targetColony && targetColony.postalSubsidies >= 2
          
          const isButtonEnabled = currentLocationHasRider && hasSufficientSubsidy
          
          return (
            <button
              onClick={async () => {
                const result = sendCorrespondence(delegate.id, currentColony)
                if (!result.success) {
                  alert(result.message || "Cannot send correspondence.")
                } else {
                  alert(`✓ Letter sent to ${delegate.name}!\n`)  
                  alert(`Cost: $${result.cost}\n`)
                  alert(`Estimated delivery time: ${result.daysTravel} day(s)`)
                }
              }}
              style={{
                padding: '15px',
                background: isButtonEnabled ? '#2E5A27' : '#ccc',
                color: isButtonEnabled ? 'white' : '#666',
                border: 'none',
                borderRadius: '8px',
                cursor: isButtonEnabled ? 'pointer' : 'not-allowed',
                fontWeight: 'bold',
                fontSize: '14px',
                textAlign: 'left',
                position: 'relative'
              }}
            >
              📧 Mail Correspondence
              <div style={{ fontSize: '10px', fontWeight: 'normal', opacity: 0.9, marginTop: '5px' }}>
                • Target colony pays postage ({delegate.colony}'s subsidies) • Requires rider at current location
              </div>
            </button>
          )
        })()}
        
        {/* Meet Privately Button */}
        <button
          onClick={async () => {
            const result = meetPrivately(delegate.id)
            if (!result.success) {
              alert(`Insufficient personal funds! You need $${result.cost || 3} to meet privately.`)
            } else {
              alert(`✓ Met with ${delegate.name} successfully!\n`)                              
              alert(`Cost: $${result.cost}`)
              alert(`Travel time: ${result.daysTravel} day(s)`)
            }
          }}
          style={{
            padding: '15px',
            background: resources.personalFunds >= 3 ? '#D4AF37' : '#ccc',
            color: resources.personalFunds >= 3 ? '#2C1B18' : '#666',
            border: 'none',
            borderRadius: '8px',
            cursor: resources.personalFunds >= 3 ? 'pointer' : 'not-allowed',
            fontWeight: 'bold',
            fontSize: '14px',
            textAlign: 'left',
            position: 'relative'
          }}
        >
          👔 Meet in Private
          <div style={{ fontSize: '10px', fontWeight: 'normal', opacity: 0.9, marginTop: '5px' }}>
            • Deducts from Committee of Five Funds ($3/day) • Updates current location
          </div>
        </button>
      </div>
    </div>
  )
}

export default DelegatePanel
