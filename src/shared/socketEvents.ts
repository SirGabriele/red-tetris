export interface ClientToServerEvents {
    'drop-soft': () => void;
    'drop-hard': () => void;
    'join-room': () => void;
    'move-left': () => void;
    'move-right': () => void;
    'rotate': () => void;
}

export type ClientToServerEventsKeys = keyof ClientToServerEvents;

export interface ServerToClientEvents {
    'tick': (data: Readonly<string>) => void;
    'new-player-join': (data: Readonly<{ canStartGame: boolean }>) => void;
}

export type ServerToClientEventsKeys = keyof ServerToClientEvents;
