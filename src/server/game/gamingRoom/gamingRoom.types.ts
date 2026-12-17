import {RTID} from "@server/socket/socket.types.ts";

export type PlayerState = 'waiting' | 'playing';

export interface IGamingRoom {
    host: RTID | null;
    buckets: ReadonlyMap<PlayerState, ReadonlySet<RTID>>;
    totalPlayers: number;
    empty: boolean;
    join: (id: RTID) => void;
    leave: (id: RTID) => void;
    start: () => void;
    stop: () => void;
    moveLeft: (id: RTID) => void;
    moveRight: (id: RTID) => void;
    rotate: (id: RTID) => void;
    dropSoft: (id: RTID) => void;
    dropHard: (id: RTID) => void;
}
