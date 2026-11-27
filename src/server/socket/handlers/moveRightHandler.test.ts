import {beforeEach, describe, expect, it} from 'vitest';
import {mock, mockReset} from 'vitest-mock-extended';
import {moveRightHandler} from '@server/socket/handlers/moveRightHandler.ts'; // adjust path if needed
import {RTID, RTSocket} from '@server/socket/socket.types.ts';
import {GamingRoom} from '@server/game/gamingRoom/gamingRoom.ts';
import EventEmitter from "node:events";
import {ClientToServerEventsKeys} from "@shared/socketEvents.ts";

describe('moveRightHandler', () => {
    const PLAYER_ID: RTID = 'player-1';
    const mockSocket = mock<RTSocket>();
    const mockRoom = mock<GamingRoom>();
    const emitter = new EventEmitter();

    beforeEach(() => {
        emitter.removeAllListeners();
        mockReset(mockSocket);
        mockReset(mockRoom);
        Object.defineProperty(mockSocket, 'id', { value: PLAYER_ID, configurable: true });

        mockSocket.on.mockImplementation((_, listener) => {
            (listener as () => void)();
            return mockSocket;
        })
    });

    it('should register a "move-right" listener and call room.moveRight with socket.id', () => {
        moveRightHandler(mockSocket, mockRoom);

        emitter.emit(('move-right' satisfies ClientToServerEventsKeys));

        expect(mockSocket.on).toHaveBeenCalledTimes(1);
        expect(mockSocket.on).toHaveBeenCalledWith('move-right', expect.any(Function));

        expect(mockRoom.moveRight).toHaveBeenCalledTimes(1);
        expect(mockRoom.moveRight).toHaveBeenCalledWith(PLAYER_ID);
    });
});