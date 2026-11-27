import pino from 'pino';

export const logger = pino({
    base: { roomID: '-', playerName: '-', socketID: '-' },
    transport: {
        target: 'pino-pretty',
        options: {
            colorize: true,
            hideObject: true,
            ignore: 'pid,hostname',
            messageFormat: '[Room {roomID}] ({playerName} | {socketID}) - {msg}',
        }
    },
});