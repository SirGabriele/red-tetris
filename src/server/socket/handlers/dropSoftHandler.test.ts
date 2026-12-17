import {beforeEach, describe, expect, it} from 'vitest';
import {mock, mockReset} from 'vitest-mock-extended';
import {dropSoftHandler} from '@server/socket/handlers/dropSoftHandler.ts'; // adjust path if needed
import {RTID, RTSocket} from '@server/socket/socket.types.ts';
import {GamingRoom} from '@server/game/gamingRoom/gamingRoom.ts';
import EventEmitter from "node:events";
import {ClientToServerEventsKeys} from "@shared/socketEvents.ts";

describe('softHardHandler', () => {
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

    it('should register a "drop-soft" listener and call room.dropSoft with socket.id', () => {
        dropSoftHandler(mockSocket, mockRoom);

        emitter.emit(('drop-soft' satisfies ClientToServerEventsKeys));

        expect(mockSocket.on).toHaveBeenCalledTimes(1);
        expect(mockSocket.on).toHaveBeenCalledWith('drop-soft', expect.any(Function));

        expect(mockRoom.dropSoft).toHaveBeenCalledTimes(1);
        expect(mockRoom.dropSoft).toHaveBeenCalledWith(PLAYER_ID);
    });
});