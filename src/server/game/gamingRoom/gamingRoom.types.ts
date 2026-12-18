import {PlayingState} from "@shared/types/player.type.ts";

export interface IGamingRoom {
    host: string | null;
    buckets: ReadonlyMap<PlayingState, ReadonlySet<string>>;
    empty: boolean;
    join: (id: string, playerName: string) => void;
    leaveLobby: (id: string) => void;
    startGame: () => void;
    stop: () => void;
    moveLeft: (id: string) => void;
    moveRight: (id: string) => void;
    rotate: (id: string) => void;
    dropSoft: (id: string) => void;
    dropHard: (id: string) => void;
}
