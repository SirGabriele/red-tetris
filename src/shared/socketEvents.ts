import {Player} from "./types/player.type";

export interface ClientToServerEvents {
    'drop-soft': () => void;
    'drop-hard': () => void;
    'join-room': () => void;
    'move-left': () => void;
    'move-right': () => void;
    'rotate': () => void;
    'start-game': () => void;
    'leave-lobby': () => void;
}

export type ClientToServerEventsKeys = keyof ClientToServerEvents;

export type TickPayload = Readonly<{
    players: ReadonlyArray<Player>;
}>;

export type RosterUpdatePayload = Readonly<{
    canStartGame: boolean;
    players: ReadonlyArray<Player>;
}>;

export interface ServerToClientEvents {
    'tick': (data: TickPayload) => void;
    'roster-update': (data: RosterUpdatePayload) => void;
}

export type ServerToClientEventsKeys = keyof ServerToClientEvents;
