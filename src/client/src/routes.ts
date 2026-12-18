export const ROUTES = {
    HOME: '/',
    FORM: '/form',
    SCOREBOARD: '/scoreboard'
} as const;

export const ROUTE_PATTERNS = {
    GAME_ROOM: '/:roomId?/:playerName?',
} as const;

export const getGameRoomRoute = (
    roomId: string, playerName: string
) => `/${encodeURIComponent(roomId)}/${encodeURIComponent(playerName)}`