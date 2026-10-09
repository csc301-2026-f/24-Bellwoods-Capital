import { updateLocale } from 'moment';
import { createContext, useState } from 'react';

// Create a Context
export const BottomAreaContext = createContext({
  journey: '',
  
  updateSharedJourney: () => {},

  updateSharedIncompleteQuests: () => {},

  expanded: true,
  showQuests: () => {}
})

// Create a Provider component
export const BottomAreaContextProvider = ({ children }) => {
  const [journey, setJourney] = useState('');
  const [expanded, setExpanded] = useState(false);

  const updateSharedData = (journey) => {
    setJourney(journey);
  };

  const showQuests = () => setExpanded(!expanded);

  return (
    <BottomAreaContext.Provider value={{journey, updateSharedData, expanded, showQuests}}>
      {children}
    </BottomAreaContext.Provider>
  );
};
