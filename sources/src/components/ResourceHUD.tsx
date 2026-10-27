import React from 'react'
import { useGameStore } from '../store/GameStore'

const ResourceHUD: React.FC = () => {
  const { resources, currentDate, currentColony } = useGameStore()
  
  return (
    <div style={{
      display: 'flex',
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: '15px 20px',
      background: '#fff',
      borderRadius: '8px',
      marginBottom: '20px',
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
      gap: '20px',
      flexWrap: 'wrap'
    }}>
      {/* Current Colony - Red Bar */}
      <div style={{ 
        textAlign: 'center',
        flex: '1',
        minWidth: '150px'
      }}>
        <div style={{ fontSize: '11px', opacity: 0.7, marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Current Location</div>
        <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#DC143C' }}>
          {currentColony || 'Philadelphia'}
        </div>
      </div>
      
      {/* Date Display */}
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '11px', opacity: 0.7, marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Date</div>
        <div style={{ fontSize: '16px', fontWeight: 'bold', color: '#2C1B18' }}>
          {currentDate}
        </div>
      </div>
      
      {/* Committee of Five Funds */}
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '11px', opacity: 0.7, marginBottom: '5px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Committee of Five Funds</div>
        <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#D4AF37' }}>
          ${resources.personalFunds}
        </div>
        <div style={{ fontSize: '9px', opacity: 0.6, marginTop: '3px' }}>
          (${resources.maxPersonalFunds} max)
        </div>
      </div>
      
    </div>
  )
}

export default ResourceHUD
