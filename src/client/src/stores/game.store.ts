import {create} from 'zustand';

interface GameSocketState {
    roomId: string | null;
    playerName: string | null;
    setters: {
        setRoomId: (roomId: string) => void;
        setPlayerName: (playerName: string) => void;
    }
}

const INITIAL_STATE: Omit<GameSocketState, 'setters'> = {
    roomId: null,
    playerName: null,
}

export const useGameSocket = create<GameSocketState>()((set) => ({
    ...INITIAL_STATE,
    setters: {
        setRoomId: (roomId: string) => set({ roomId }),
        setPlayerName: (playerName: string) => set({ playerName }),
    }
}));

export const useGameRoomId = () => useGameSocket((state) => state.roomId);
export const useGamePlayerName = () => useGameSocket((state) => state.playerName);