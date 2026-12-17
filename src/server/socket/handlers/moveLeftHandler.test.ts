import {beforeEach, describe, expect, it} from 'vitest';
import {mock, mockReset} from 'vitest-mock-extended';
import {moveLeftHandler} from '@server/socket/handlers/moveLeftHandler.ts'; // adjust path if needed
import {RTID, RTSocket} from '@server/socket/socket.types.ts';
import {GamingRoom} from '@server/game/gamingRoom/gamingRoom.ts';
import EventEmitter from "node:events";
import {ClientToServerEventsKeys} from "@shared/socketEvents.ts";

describe('moveLeftHandler', () => {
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

    it('should register a "move-left" listener and call room.moveLeft with socket.id', () => {
        moveLeftHandler(mockSocket, mockRoom);

        emitter.emit(('move-left' satisfies ClientToServerEventsKeys));

        expect(mockSocket.on).toHaveBeenCalledTimes(1);
        expect(mockSocket.on).toHaveBeenCalledWith('move-left', expect.any(Function));

        expect(mockRoom.moveLeft).toHaveBeenCalledTimes(1);
        expect(mockRoom.moveLeft).toHaveBeenCalledWith(PLAYER_ID);
    });
});