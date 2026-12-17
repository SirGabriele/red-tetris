import pino from 'pino';

export const logger = pino({
    base: { roomId: '-', playerName: '-', socketId: '-' },
    transport: {
        target: 'pino-pretty',
        options: {
            colorize: true,
            hideObject: true,
            ignore: 'pid,hostname',
            messageFormat: '[Room {roomId}] ({playerName} | {socketId}) - {msg}',
        }
    },
});