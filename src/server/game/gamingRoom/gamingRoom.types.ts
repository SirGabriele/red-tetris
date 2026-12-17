import {PlayerState} from "@shared/types/player.type.ts";

export interface IGamingRoom {
    host: string | null;
    buckets: ReadonlyMap<PlayerState, ReadonlySet<string>>;
    totalPlayers: number;
    empty: boolean;
    join: (id: string, playerName: string) => void;
    leave: (id: string) => void;
    start: () => void;
    stop: () => void;
    moveLeft: (id: string) => void;
    moveRight: (id: string) => void;
    rotate: (id: string) => void;
    dropSoft: (id: string) => void;
    dropHard: (id: string) => void;
}
