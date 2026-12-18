import {beforeEach, describe, expect, it} from 'vitest';
import {mock, mockReset} from 'vitest-mock-extended';
import EventEmitter from 'node:events';
import {RTSocket} from '@server/socket/socket.types.ts';
import {GamingRoom} from '@server/game/gamingRoom/gamingRoom.ts';
import {ClientToServerEventsKeys} from '@shared/socketEvents.ts';
import {startGameHandler} from '@server/socket/handlers/startGameHandler.ts';
import {rotateHandler} from '@server/socket/handlers/rotateHandler.ts';
import {dropHardHandler} from "@server/socket/handlers/dropHardHandler.ts";
import {dropSoftHandler} from "@server/socket/handlers/dropSoftHandler.ts";
import {moveLeftHandler} from "@server/socket/handlers/moveLeftHandler.ts";
import {moveRightHandler} from "@server/socket/handlers/moveRightHandler.ts";
import {leaveLobbyHandler} from "@server/socket/handlers/leaveLobbyHandler.ts";

type HandlerTestCase = {
    name: string;
    event: ClientToServerEventsKeys;
    handler: (socket: RTSocket, room: GamingRoom) => void;
    roomMethod: keyof GamingRoom;
    expectedArgs: unknown[];
    checkDisconnect?: boolean;
};

describe('socket handlers', () => {
    const PLAYER_ID = 'player-1';
    const mockSocket = mock<RTSocket>();
    const mockRoom = mock<GamingRoom>();
    const emitter = new EventEmitter();

    beforeEach(() => {
        emitter.removeAllListeners();
        mockReset(mockSocket);
        mockReset(mockRoom);
        Object.defineProperty(mockSocket, 'id', { value: PLAYER_ID, configurable: true });

        mockSocket.on.mockImplementation((event, listener) => {
            emitter.on(event, listener);
            return mockSocket;
        });
    });

    const cases: Array<HandlerTestCase> = [
        {
            name: 'dropHardHandler',
            event: 'drop-hard',
            handler: dropHardHandler,
            roomMethod: 'dropHard',
            expectedArgs: [PLAYER_ID],
        },
        {
            name: 'dropSoftHandler',
            event: 'drop-soft',
            handler: dropSoftHandler,
            roomMethod: 'dropSoft',
            expectedArgs: [PLAYER_ID],
        },
        {
            name: 'leaveLobbyHandler',
            event: 'leave-lobby',
            handler: leaveLobbyHandler,
            roomMethod: 'leaveLobby',
            expectedArgs: [PLAYER_ID],
            checkDisconnect: true,
        },
        {
            name: 'moveLeftHandler',
            event: 'move-left',
            handler: moveLeftHandler,
            roomMethod: 'moveLeft',
            expectedArgs: [PLAYER_ID],
        },
        {
            name: 'moveRightHandler',
            event: 'move-right',
            handler: moveRightHandler,
            roomMethod: 'moveRight',
            expectedArgs: [PLAYER_ID],
        },
        {
            name: 'rotateHandler',
            event: 'rotate',
            handler: rotateHandler,
            roomMethod: 'rotate',
            expectedArgs: [PLAYER_ID],
        },
        {
            name: 'startGameHandler',
            event: 'start-game',
            handler: startGameHandler,
            roomMethod: 'startGame',
            expectedArgs: [],
        }
    ];

    it.each(cases)(
        '$name should register a "$event" listener and call room.$roomMethod',
        ({ event, handler, roomMethod, expectedArgs, checkDisconnect }) => {
            handler(mockSocket, mockRoom);

            expect(mockSocket.on).toHaveBeenCalledExactlyOnceWith(event, expect.any(Function));
            expect(mockRoom[roomMethod]).not.toHaveBeenCalled();

            emitter.emit(event);

            expect(mockRoom[roomMethod]).toHaveBeenCalledExactlyOnceWith(...expectedArgs);

            if (checkDisconnect) {
                expect(mockSocket.disconnect).toHaveBeenCalledOnce();
            } else {
                expect(mockSocket.disconnect).not.toHaveBeenCalled();
            }
        }
    );
});