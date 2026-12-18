import {beforeEach, describe, expect, it} from 'vitest';
import {mock, mockReset} from 'vitest-mock-extended';
import {SocketBroadcaster} from '@server/game/gamingRoom/socketBroadcaster.ts';
import {RTServer} from '@server/socket/socket.types.ts';
import {RosterUpdatePayload, TickPayload} from "@shared/socketEvents.ts";

describe('SocketBroadcaster', () => {
    const ROOM_ID: string = 'room-1';
    const PLAYER_1_ID: string = 'player-1';

    const mockIo = mock<RTServer>();
    const mockBroadcastOperator = mock<ReturnType<RTServer['to']>>();

    beforeEach(() => {
        mockReset(mockIo);
        mockReset(mockBroadcastOperator);
        mockIo.to.mockReturnValue(mockBroadcastOperator);
    });

    describe('emitToRoom', () => {
        it('should emit the event and payload to the specified room', () => {
            const broadcaster = new SocketBroadcaster(mockIo);
            const data: TickPayload = { players: [] };

            broadcaster.emitToRoom(ROOM_ID, 'tick', data);

            expect(mockIo.to).toHaveBeenCalledExactlyOnceWith(ROOM_ID);
            expect(mockBroadcastOperator.emit).toHaveBeenCalledExactlyOnceWith('tick', data);
        });
    });

    describe('emitToPlayer', () => {
        it('should emit the event and payload to the specified player', () => {
            const broadcaster = new SocketBroadcaster(mockIo);
            const data: RosterUpdatePayload = { canStartGame: false, players: [] };

            broadcaster.emitToPlayer(PLAYER_1_ID, 'roster-update', data);

            expect(mockIo.to).toHaveBeenCalledExactlyOnceWith(PLAYER_1_ID);
            expect(mockBroadcastOperator.emit).toHaveBeenCalledExactlyOnceWith('roster-update', data);
        });
    });
});