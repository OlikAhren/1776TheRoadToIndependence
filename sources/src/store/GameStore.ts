import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { GameState, Delegate, Colony } from '../types/game'
import delegatesData from '../data/delegates.json'

// Convert JSON data to game format
const initialDelegates: Delegate[] = delegatesData.delegates.map(d => ({
  id: d.id,
  name: d.name,
  colony: d.colony,
  supportLevel: d.supportLevel,
  profile: d.profile,
  overview: d.overview,
  committeeOfFive: d.committeeOfFive || false
}))

// Create colonies with proper coordinates for map shape
const createColoniesMap = (): Colony[] => {
  // Create a rough map shape of the 13 colonies (normalized coordinates)
  const colonyLayout: { [key: string]: { x: number; y: number; size: number } } = {
    // Southern states (bottom right)
    "Georgia": { x: 0.85, y: 0.90, size: 0.8 },
    "South Carolina": { x: 0.82, y: 0.75, size: 0.85 },
    "North Carolina": { x: 0.80, y: 0.62, size: 0.9 },
    // Middle-southern
    "Virginia": { x: 0.78, y: 0.52, size: 1.0 },
    "Maryland": { x: 0.75, y: 0.45, size: 0.85 },
    "Delaware": { x: 0.74, y: 0.42, size: 0.7 },
    // Northern states (top left)
    "Pennsylvania": { x: 0.68, y: 0.45, size: 0.95 },
    "New Jersey": { x: 0.70, y: 0.38, size: 0.8 },
    "New York": { x: 0.65, y: 0.32, size: 0.9 },
    "Connecticut": { x: 0.60, y: 0.28, size: 0.8 },
    "Rhode Island": { x: 0.63, y: 0.26, size: 0.65 },
    "Massachusetts": { x: 0.62, y: 0.22, size: 0.85 },
    "New Hampshire": { x: 0.58, y: 0.15, size: 0.8 }
  }

  // Initial postal riders per colony
  const initialRiders: { [key: string]: number } = {
    "Virginia": 5,
    "Pennsylvania": 3,
    "Massachusetts": 3,
    "Maryland": 3,
    "North Carolina": 3,
    "Connecticut": 2,
    "New York": 2,
    "South Carolina": 1,
    "New Jersey": 1,
    "New Hampshire": 1,
    "Rhode Island": 0,
    "Georgia": 1,
    "Delaware": 0
  }

  // Initial postal subsidies per colony ($)
  const initialSubsidies: { [key: string]: number } = {
    "Virginia": 20,
    "Maryland": 20,
    "North Carolina": 20,
    "South Carolina": 20,
    "Georgia": 20,
    "Pennsylvania": 15,
    "New York": 15,
    "New Jersey": 15,
    "Delaware": 15,
    "Massachusetts": 10,
    "Connecticut": 10,
    "Rhode Island": 10,
    "New Hampshire": 10
  }

  return Object.entries(colonyLayout).map(([name, coords], index) => {
    // Get delegates for this colony
    const colonyDelegates = initialDelegates.filter(d => d.colony === name)
    
    return {
      id: `colony_${index}`,
      name: name,
      supportLevel: colonyDelegates.length > 0 
        ? Math.round(colonyDelegates.reduce((sum, d) => sum + d.supportLevel, 0) / colonyDelegates.length)
        : 70,
      delegateIds: colonyDelegates.map(d => d.id),
      x: coords.x,
      y: coords.y,
      size: coords.size,
      postalRiders: initialRiders[name] || 0,
      postalSubsidies: initialSubsidies[name] || 10
    }
  })
}

const initialColonies = createColoniesMap()

const defaultResources = {
  personalFunds: 100, // Committee of Five personal funds (separate from colony postal subsidies)
  maxPersonalFunds: 100
}

const defaultGameState: GameState = {
  currentDate: 'June 7, 1776',
  currentColony: 'Pennsylvania', // Starting location
  resources: defaultResources,
  delegates: initialDelegates,
  colonies: initialColonies,
  travelEvents: [],
  gameMode: 'historical',
  selectedColonyId: null,
  selectedDelegateId: null
}

interface GameActions {
  selectColony: (colonyId: string) => void
  setSelectedDelegateId: (delegateId: string | null) => void
  sendCorrespondence: (delegateId: string, targetColony: string) => { success: boolean; cost: number; daysTravel: number }
  meetPrivately: (delegateId: string) => { success: boolean; cost: number; daysTravel: number }
  setGameMode: (mode: 'historical'|'sandbox'|'educational') => void
  loadDelegateData: () => void
  advanceDateByDays: (days: number) => void
  getDelegateForColony: (colonyName: string) => Delegate[]
  getTravelTime: (fromColony: string, toColony: string) => number
  triggerRandomTravelEvent: () => void
}

export const useGameStore = create<GameState & GameActions>()(
  persist(
    (set, get) => ({
      ...defaultGameState,
      
      selectColony: (colonyId) => set({ selectedColonyId: colonyId }),
      
      setSelectedDelegateId: (delegateId) => set({ selectedDelegateId: delegateId }),
      
      loadDelegateData: () => {
        // Already loaded at startup via delegatesData import
        console.log('Delegate data loaded successfully')
      },
      
      sendCorrespondence: (delegateId, targetColony) => {
        const { delegates, colonies, currentColony } = get()
        const delegate = delegates.find(d => d.id === delegateId)
        
        if (!delegate) {
          return { success: false, cost: 0, daysTravel: 0 }
        }
        
        // Check if there's a rider available in current colony
        const currentColonyData = colonies.find(c => c.name === currentColony)
        if (!currentColonyData || currentColonyData.postalRiders <= 0) {
          return { success: false, cost: 0, daysTravel: 0, message: "No postal riders available in your current location!" }
        }
        
        const travelDays = get().getTravelTime(delegate.colony, targetColony)
        const baseCost = travelDays * 1 // $1 per day of travel
        
        // Apply or check for random events
        let finalCost = baseCost
        let extraDelay = 0
        let eventApplied = false
        const eventRoll = Math.random()
        
        // 40% chance for any event (positive OR negative)
        if (eventRoll < 0.4) {
          const eventTypeRoll = Math.random()
          
          if (eventTypeRoll < 0.5) {
            // NEGATIVE EVENT (20% overall)
            const negatives = [
              { name: "British Troops Intercept Courier", costMod: 15, delayMod: 1 },
              { name: "Bad Weather Delays Mail", costMod: 0, delayMod: 3 },
              { name: "Royal Navy Patrol Detected", costMod: 8, delayMod: 1 },
              { name: "Loyalist Road Blockage", costMod: 0, delayMod: 2 },
              { name: "Supply Train Ambushed", costMod: 12, delayMod: 1 }
            ]
            const selectedEvent = negatives[Math.floor(Math.random() * negatives.length)]
            finalCost += selectedEvent.costMod
            extraDelay = selectedEvent.delayMod
            eventApplied = true
            
            console.log(`⚠️ EVENT: ${selectedEvent.name} - Additional cost: $${selectedEvent.costMod}, Delay: +${selectedEvent.delayMod} day(s)`)
          } else {
            // POSITIVE EVENT (20% overall)
            const positives = [
              { name: "Perfect Travel Weather", costMod: -5, delayMod: -1 },
              { name: "British Ship Defeated by Privateers", costMod: 0, delayMod: -1 },
              { name: "Colonial Militia Escort Provided", costMod: -3, delayMod: 0 },
              { name: "Favorable River Currents", costMod: 0, delayMod: -1 },
              { name: "Postmaster Fast Track Delivery", costMod: -2, delayMod: -1 }
            ]
            const selectedEvent = positives[Math.floor(Math.random() * positives.length)]
            finalCost = Math.max(0, finalCost + selectedEvent.costMod)
            extraDelay = selectedEvent.delayMod
            eventApplied = true
            
            console.log(`✓ EVENT: ${selectedEvent.name} - Savings: $${Math.abs(selectedEvent.costMod)}, Time Saved: ${Math.abs(extraDelay)} day(s)`)
          }
        }
        
        // Check if target colony has enough postal subsidies
        const targetColonyData = colonies.find(c => c.name === targetColony)
        if (!targetColonyData || targetColonyData.postalSubsidies < finalCost) {
          return { success: false, cost: 0, daysTravel: 0, message: `Insufficient postal subsidies in ${targetColony}!` }
        }
        
        // Check if current location has a rider available to send
        const currentColonyData = colonies.find(c => c.name === currentColony)
        if (!currentColonyData || currentColonyData.postalRiders <= 0) {
          return { success: false, cost: 0, daysTravel: 0, message: "No postal riders available at your current location!" }
        }
        
        // Transfer rider and deduct from colony's postal subsidies
        const currentColonyIndex = colonies.findIndex(c => c.name === currentColony)
        const targetColonyIndex = colonies.findIndex(c => c.name === targetColony)
        
        if (currentColonyIndex === -1 || targetColonyIndex === -1) {
          return { success: false, cost: 0, daysTravel: 0, message: "Invalid colony selection!" }
        }
        
        const newColonies = [...colonies]
        
        // Decrease riders from current colony (they send the mail)
        newColonies[currentColonyIndex] = {
          ...newColonies[currentColonyIndex],
          postalRiders: newColonies[currentColonyIndex].postalRiders - 1
        }
        
        // Increase riders at target colony AND deduct their subsidy costs (they pay for the service!)
        newColonies[targetColonyIndex] = {
          ...newColonies[targetColonyIndex],
          postalRiders: newColonies[targetColonyIndex].postalRiders + 1,
          postalSubsidies: Math.max(0, newColonies[targetColonyIndex].postalSubsidies - finalCost)
        }
        
        set({
          colonies: newColonies,
          selectedDelegateId: null
        })
        
        return {
          success: true,
          cost: finalCost,
          daysTravel: travelDays + extraDelay,
          eventApplied: eventApplied,
          message: eventApplied ? (extraDelay > 0 ? `Routed around British forces (+${extraDelay} day)` : `Saved time with favorable conditions (-${Math.abs(extraDelay)} day)`) : null
        }
      },
      
      meetPrivately: (delegateId) => {
        const { delegates, resources, currentDate, colonies, currentColony } = get()
        const delegate = delegates.find(d => d.id === delegateId)
        
        if (!delegate) {
          return { success: false, cost: 0, daysTravel: 0 }
        }
        
        // Meeting requires traveling to delegate's colony
        const travelDays = get().getTravelTime(currentColony, delegate.colony)
        const baseCost = travelDays * 3 // $3 per day for private meetings
        
        // Check if personal funds are sufficient
        if (resources.personalFunds < baseCost) {
          return { success: false, cost: 0, daysTravel: 0, message: "Insufficient personal funds!" }
        }
        
        // Deduct costs from PERSONAL FUNDS (not from any colony's postal subsidies)
        const newPersonalFunds = resources.personalFunds - baseCost
        set({
          resources: {
            ...resources,
            personalFunds: newPersonalFunds
          },
          selectedDelegateId: null,
          currentColony: delegate.colony, // UPDATE CURRENT LOCATION
          currentDate: (() => {
            const today = new Date(currentDate)
            const arrivalDate = new Date(today)
            arrivalDate.setDate(arrivalDate.getDate() + travelDays)
            return arrivalDate.toLocaleDateString('en-US', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })
          })(),
          colonies: colonies // Colonies remain UNCHANGED (no subsidy or rider changes)
        })
        
        return {
          success: true,
          cost: baseCost,
          daysTravel: travelDays
        }
      },
      
      setGameMode: (mode) => set({ gameMode: mode }),
      
      getDelegateForColony: (colonyName) => {
        const { delegates } = get()
        return delegates.filter(d => d.colony === colonyName)
      },
      
      getTravelTime: (fromColony: string, toColony: string): number => {
        const travelTimesMap: { [key: string]: { [key: string]: number } } = delegatesData.travelTimes
        const travelTimes = travelTimesMap[fromColony]
        return travelTimes?.[toColony] || 7 // Default 7 days if colony not found
      },
      
      advanceDateByDays: (days) => {
        set((state) => {
          const today = new Date(state.currentDate)
          const newDate = new Date(today)
          newDate.setDate(newDate.getDate() + days)
          
          return {
            currentDate: newDate.toLocaleDateString('en-US', { 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })
          }
        })
      },
      
      triggerRandomTravelEvent: () => {
        set((state) => {
          const randomEvent = state.travelEvents[Math.floor(Math.random() * state.travelEvents.length)]
          
          if (randomEvent && randomEvent.impactOnTravel) {
            // Apply event impact
            const { currentDate } = state
            const today = new Date(currentDate)
            const delayDays = randomEvent.impactOnTravel
            
            const newDate = new Date(today)
            newDate.setDate(newDate.getDate() + delayDays)
            
            return {
              currentDate: newDate.toLocaleDateString('en-US', { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })
            }
          }
          
          return state
        })
      }
    }),
    {
      name: 'declaration1776-save',
      version: 3,
      partialize: (state) => ({
        currentDate: state.currentDate,
        currentColony: state.currentColony,
        resources: state.resources,
        delegates: state.delegates,
        colonies: state.colonies,
        gameMode: state.gameMode,
        selectedColonyId: state.selectedColonyId,
        selectedDelegateId: state.selectedDelegateId
      })
    }
  )
)
