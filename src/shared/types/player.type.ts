export type PlayingState = 'waiting' | 'playing';

export type Player = {
    id: string;
    name: string;
    state: PlayingState;
}