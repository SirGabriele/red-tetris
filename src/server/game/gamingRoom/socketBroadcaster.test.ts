import {beforeEach, describe, expect, it, vi} from 'vitest';
import {mock, mockReset} from 'vitest-mock-extended';
import {SocketBroadcaster} from '@server/game/gamingRoom/socketBroadcaster.ts';
import {RTServer} from '@server/socket/socket.types.ts';

describe('SocketBroadcaster', () => {
    const ROOM_ID: string = 'room-1';
    const PLAYER_1_ID: string = 'player-1';
    const PLAYER_2_ID: string = 'player-2';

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

            broadcaster.emitToRoom(ROOM_ID, 'tick', 'game is refreshed');

            expect(mockIo.to).toHaveBeenCalledTimes(1);
            expect(mockIo.to).toHaveBeenCalledWith(ROOM_ID);
            expect(mockBroadcastOperator.emit).toHaveBeenCalledTimes(1);
            expect(mockBroadcastOperator.emit).toHaveBeenCalledWith('tick', 'game is refreshed');
        });
    });

    describe('emitCustomDataToEachPlayers', () => {
        it('should build and emit personalized data to each player in the set', () => {
            const broadcaster = new SocketBroadcaster(mockIo);
            const players = new Set<string>([PLAYER_1_ID, PLAYER_2_ID]);
            const buildCustomData = vi.fn((id: string) => [
                { canStartGame: id === PLAYER_1_ID },
            ] as [{ canStartGame: boolean }]);

            broadcaster.emitCustomDataToEachPlayers(players, 'new-player-join', buildCustomData);

            expect(buildCustomData).toHaveBeenCalledTimes(2);
            expect(buildCustomData).toHaveBeenNthCalledWith(1, PLAYER_1_ID);
            expect(buildCustomData).toHaveBeenNthCalledWith(2, PLAYER_2_ID);

            expect(mockIo.to).toHaveBeenCalledTimes(2);
            expect(mockIo.to).toHaveBeenNthCalledWith(1, PLAYER_1_ID);
            expect(mockIo.to).toHaveBeenNthCalledWith(2, PLAYER_2_ID);

            expect(mockBroadcastOperator.emit).toHaveBeenCalledTimes(2);
            expect(mockBroadcastOperator.emit).toHaveBeenNthCalledWith(1, 'new-player-join', {
                canStartGame: true,
            });
            expect(mockBroadcastOperator.emit).toHaveBeenNthCalledWith(2, 'new-player-join', {
                canStartGame: false,
            });
        });

        it('should not emit anything when the players set is empty', () => {
            const broadcaster = new SocketBroadcaster(mockIo);
            const buildCustomData = vi.fn();

            broadcaster.emitCustomDataToEachPlayers(
                new Set<RTID>(),
                'new-player-join',
                buildCustomData
            );

            expect(buildCustomData).not.toHaveBeenCalled();
            expect(mockIo.to).not.toHaveBeenCalled();
            expect(mockBroadcastOperator.emit).not.toHaveBeenCalled();
        });
    });
});