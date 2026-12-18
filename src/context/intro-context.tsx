import { createContext, useContext } from 'react';

// True once the arcade intro has finished (or was skipped).
// The header logo waits for this, so its VS drop isn't hidden behind the intro.
export const IntroDoneContext = createContext(true);

export const useIntroDone = () => useContext(IntroDoneContext);
