import {beforeEach, describe, expect, it} from 'vitest';
import {mock, mockReset} from 'vitest-mock-extended';
import {dropHardHandler} from '@server/socket/handlers/dropHardHandler.ts'; // adjust path if needed
import {RTID, RTSocket} from '@server/socket/socket.types.ts';
import {GamingRoom} from '@server/game/gamingRoom/gamingRoom.ts';
import EventEmitter from "node:events";
import {ClientToServerEventsKeys} from "@shared/socketEvents.ts";

describe('dropHardHandler', () => {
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

    it('should register a "drop-hard" listener and call room.dropHard with socket.id', () => {
        dropHardHandler(mockSocket, mockRoom);

        emitter.emit(('drop-hard' satisfies ClientToServerEventsKeys));

        expect(mockSocket.on).toHaveBeenCalledTimes(1);
        expect(mockSocket.on).toHaveBeenCalledWith('drop-hard', expect.any(Function));

        expect(mockRoom.dropHard).toHaveBeenCalledTimes(1);
        expect(mockRoom.dropHard).toHaveBeenCalledWith(PLAYER_ID);
    });
});