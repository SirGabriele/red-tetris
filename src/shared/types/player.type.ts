export type PlayerState = 'waiting' | 'playing';

export type Player = {
    id: string;
    name: string;
    state: PlayerState;
}