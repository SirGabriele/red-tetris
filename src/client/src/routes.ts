export const ROUTES = {
    HOME: '/',
    GAME: '/game',
    SCOREBOARD: '/scoreboard'
} as const;

export const ROUTE_PATTERNS = {
    GAME: '/game/:roomId?/:playerName?',
} as const;

export const getGameRoomRoute = (roomId: string, playerName: string) => `/game/${encodeURIComponent(roomId)}/${encodeURIComponent(playerName)}`