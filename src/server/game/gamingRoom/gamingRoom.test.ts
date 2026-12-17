import {beforeEach, describe, expect, it, vi} from 'vitest';
import {mock, mockReset} from 'vitest-mock-extended';
import {GamingRoom} from '@server/game/gamingRoom/gamingRoom.ts';
import {SocketBroadcaster} from '@server/game/gamingRoom/socketBroadcaster.ts';

describe('GamingRoom', () => {
    const ROOM_ID: string = '1';
    const [HOST_ID, HOST_NAME] = ['host-id', 'host-name'];
    const [PLAYER_2_ID, PLAYER_2_NAME] = ['player-2-id', 'player-2-name'];

    const mockBroadcaster = mock<SocketBroadcaster>();

    beforeEach(() => {
        vi.clearAllMocks();
        mockReset(mockBroadcaster);
    });

    describe('initialization', () => {
        it('should register the host in the waiting bucket and notify players', () => {
            const room = new GamingRoom(HOST_ID, ROOM_ID, HOST_NAME, mockBroadcaster);

            const [playerIds] = mockBroadcaster.emitCustomDataToEachPlayers.mock.calls[0]!;

            expect(room.host).toBe(HOST_ID);
            expect(room.empty).toBe(false);
            expect(room.buckets.get('waiting')?.has(HOST_ID)).toBe(true);
            expect(room.buckets.get('playing')?.size).toBe(0);

            expect(mockBroadcaster.emitCustomDataToEachPlayers).toHaveBeenCalledTimes(1);
            expect(mockBroadcaster.emitCustomDataToEachPlayers).toHaveBeenCalledWith(
                expect.anything(),
                'new-player-join',
                expect.any(Function)
            );
            expect([...playerIds]).toEqual([HOST_ID]);
        });
    });

    describe('join', () => {
        it('should add a new player to the waiting bucket and broadcast join event', () => {
            const room = new GamingRoom(HOST_ID, ROOM_ID, HOST_NAME, mockBroadcaster);

            room.join(PLAYER_2_ID, PLAYER_2_NAME);

            expect(room.empty).toBe(false);
            expect(room.host).toBe(HOST_ID);
            expect(room.buckets.get('waiting')?.has(PLAYER_2_ID)).toBe(true);
            expect(room.buckets.get('playing')?.has(PLAYER_2_ID)).toBe(false);
            expect(mockBroadcaster.emitCustomDataToEachPlayers).toHaveBeenCalledTimes(2);
        });

        it('should ignore a player who is already in the room', () => {
            const room = new GamingRoom(HOST_ID, ROOM_ID, HOST_NAME, mockBroadcaster);

            vi.clearAllMocks();

            room.join(HOST_ID, HOST_NAME);

            expect(room.empty).toBe(false);
            expect(mockBroadcaster.emitCustomDataToEachPlayers).not.toHaveBeenCalled();
        });

        it('should build per-player join payloads allowing only the host to start', () => {
            const room = new GamingRoom(HOST_ID, ROOM_ID, HOST_NAME, mockBroadcaster);

            // room.join(HOST_ID);
            room.join(PLAYER_2_ID, PLAYER_2_NAME);

            const [, , dataBuilder] = mockBroadcaster.emitCustomDataToEachPlayers.mock.calls[0]!;

            expect(dataBuilder(HOST_ID)).toEqual([{ canStartGame: true }]);
            expect(dataBuilder(PLAYER_2_ID)).toEqual([{ canStartGame: false }]);
        });
    });

    describe('leave', () => {
        it('should remove a player from all players and buckets and notify remaining players', () => {
            const room = new GamingRoom(HOST_ID, ROOM_ID, HOST_NAME, mockBroadcaster);

            room.join(PLAYER_2_ID, PLAYER_2_NAME);
            vi.clearAllMocks();

            room.leave(PLAYER_2_ID);

            expect(room.empty).toBe(false);
            expect(room.buckets.get('waiting')?.has(PLAYER_2_ID)).toBe(false);
            expect(room.buckets.get('playing')?.has(PLAYER_2_ID)).toBe(false);
            expect(mockBroadcaster.emitCustomDataToEachPlayers).toHaveBeenCalledTimes(1);
        });

        it('should promote the next oldest player to host when the current host leaves', () => {
            const [player3Id, player3Name] = ['player-3-id', 'player-3-name'];

            const room = new GamingRoom(HOST_ID, ROOM_ID, HOST_NAME, mockBroadcaster);

            room.join(PLAYER_2_ID, PLAYER_2_NAME);
            room.join(player3Id, player3Name);
            vi.clearAllMocks();

            room.leave(HOST_ID);

            expect(room.host).toBe(PLAYER_2_ID);
            expect(room.empty).toBe(false);

            const [, , dataBuilder] = mockBroadcaster.emitCustomDataToEachPlayers.mock.calls[0]!;
            expect(dataBuilder(PLAYER_2_ID)).toEqual([{ canStartGame: true }]);
            expect(dataBuilder(player3Id)).toEqual([{ canStartGame: false }]);
        });

        it('should mark the room as empty and set host to null when the last player leaves', () => {
            const room = new GamingRoom(HOST_ID, ROOM_ID, HOST_NAME, mockBroadcaster);

            room.leave(HOST_ID);

            expect(room.host).toBeNull();
            expect(room.empty).toBe(true);
            expect(room.empty).toBe(true);
        });
    });

    describe('player movement actions', () => {
        const room = new GamingRoom(HOST_ID, ROOM_ID, HOST_NAME, mockBroadcaster);

        const setPlayerPlaying = () => {
            room.start();
        };

        it('should ignore movement actions when the player is not in the playing bucket', () => {
            room.moveLeft(HOST_ID);
            room.moveRight(HOST_ID);
            room.rotate(HOST_ID);
            room.dropSoft(HOST_ID);
            room.dropHard(HOST_ID);

            expect(mockBroadcaster.emitToRoom).not.toHaveBeenCalled();
        });

        it('should broadcast moveLeft when the player is playing', () => {
            setPlayerPlaying();

            room.moveLeft(HOST_ID);

            expect(mockBroadcaster.emitToRoom).toHaveBeenCalledTimes(1);
            expect(mockBroadcaster.emitToRoom).toHaveBeenCalledWith(
                ROOM_ID,
                'tick',
                `${HOST_ID} moved left`
            );
        });

        it('should broadcast moveRight when the player is playing', () => {
            setPlayerPlaying();

            room.moveRight(HOST_ID);

            expect(mockBroadcaster.emitToRoom).toHaveBeenCalledTimes(1);
            expect(mockBroadcaster.emitToRoom).toHaveBeenCalledWith(
                ROOM_ID,
                'tick',
                `${HOST_ID} moved right`
            );
        });

        it('should broadcast rotate when the player is playing', () => {
            setPlayerPlaying();

            room.rotate(HOST_ID);

            expect(mockBroadcaster.emitToRoom).toHaveBeenCalledTimes(1);
            expect(mockBroadcaster.emitToRoom).toHaveBeenCalledWith(
                ROOM_ID,
                'tick',
                `${HOST_ID} rotated`
            );
        });

        it('should broadcast dropSoft when the player is playing', () => {
            setPlayerPlaying();

            room.dropSoft(HOST_ID);

            expect(mockBroadcaster.emitToRoom).toHaveBeenCalledTimes(1);
            expect(mockBroadcaster.emitToRoom).toHaveBeenCalledWith(
                ROOM_ID,
                'tick',
                `${HOST_ID} drop soft`
            );
        });

        it('should broadcast dropHard when the player is playing', () => {
            setPlayerPlaying();

            room.dropHard(HOST_ID);

            expect(mockBroadcaster.emitToRoom).toHaveBeenCalledTimes(1);
            expect(mockBroadcaster.emitToRoom).toHaveBeenCalledWith(
                ROOM_ID,
                'tick',
                `${HOST_ID} drop hard`
            );
        });
    });
});