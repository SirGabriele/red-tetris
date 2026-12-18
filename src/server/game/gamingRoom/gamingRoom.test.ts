import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {mock, mockReset} from 'vitest-mock-extended';
import {GamingRoom} from '@server/game/gamingRoom/gamingRoom.ts';
import {SocketBroadcaster} from '@server/game/gamingRoom/socketBroadcaster.ts';
import {Player} from "@shared/types/player.type.ts";
import {RosterUpdatePayload, TickPayload} from "@shared/socketEvents.ts";

describe('GamingRoom', () => {
    const ROOM_ID: string = '1';
    const HOST: Player = { id: 'host-id', name: 'host-name', state: 'waiting' };
    const PLAYER_2: Player = { id: 'player-2-id', name: 'player-2-name', state: 'waiting' };

    const mockBroadcaster = mock<SocketBroadcaster>();

    beforeEach(() => {
        vi.clearAllMocks();
        mockReset(mockBroadcaster);
    });

    describe('initialization', () => {
        it('should register the host in the waiting bucket and emit roster-update event', () => {
            const room = new GamingRoom(HOST.id, ROOM_ID, HOST.name, mockBroadcaster);

            expect(room.host).toBe(HOST.id);
            expect(room.empty).toBe(false);
            expect(room.buckets.get('waiting')?.has(HOST.id)).toBe(true);
            expect(room.buckets.get('playing')?.size).toBe(0);

            expect(mockBroadcaster.emitToPlayer).toHaveBeenCalledExactlyOnceWith(
                HOST.id,
                'roster-update',
                { canStartGame: true, players: [HOST] } satisfies RosterUpdatePayload
            );
        });
    });

    describe('join', () => {
        it('should add a new player to the waiting bucket and emit roster-update event', () => {
            const room = new GamingRoom(HOST.id, ROOM_ID, HOST.name, mockBroadcaster);

            vi.clearAllMocks();

            room.join(PLAYER_2.id, PLAYER_2.name);

            expect(room.empty).toBe(false);
            expect(room.host).toBe(HOST.id);
            expect(room.buckets.get('waiting')?.has(PLAYER_2.id)).toBe(true);
            expect(room.buckets.get('playing')?.has(PLAYER_2.id)).toBe(false);
            expect(mockBroadcaster.emitToPlayer).toHaveBeenCalledTimes(2);
        });

        it('should ignore a player who is already in the room', () => {
            const room = new GamingRoom(HOST.id, ROOM_ID, HOST.name, mockBroadcaster);

            vi.clearAllMocks();

            room.join(HOST.id, HOST.name);

            expect(room.empty).toBe(false);
            expect(mockBroadcaster.emitToPlayer).not.toHaveBeenCalled();
        });

        it('should build per-player roster-update payloads allowing only the host to start', () => {
            const room = new GamingRoom(HOST.id, ROOM_ID, HOST.name, mockBroadcaster);

            vi.clearAllMocks();

            room.join(PLAYER_2.id, PLAYER_2.name);

            expect(mockBroadcaster.emitToPlayer).toHaveBeenCalledTimes(2);
            expect(mockBroadcaster.emitToPlayer).toHaveBeenNthCalledWith(
                1,
                HOST.id,
                'roster-update',
                { canStartGame: true, players: [HOST, PLAYER_2] } satisfies RosterUpdatePayload
            );
            expect(mockBroadcaster.emitToPlayer).toHaveBeenNthCalledWith(
                2,
                PLAYER_2.id,
                'roster-update',
                { canStartGame: false, players: [HOST, PLAYER_2] } satisfies RosterUpdatePayload
            );
        });
    });

    describe('leaveLobby', () => {
        it('should remove a player from players map and buckets and notify remaining players', () => {
            const room = new GamingRoom(HOST.id, ROOM_ID, HOST.name, mockBroadcaster);

            room.join(PLAYER_2.id, PLAYER_2.name);

            vi.clearAllMocks();

            room.leaveLobby(PLAYER_2.id);

            expect(room.empty).toBe(false);
            expect(room.buckets.get('waiting')?.has(PLAYER_2.id)).toBe(false);
            expect(room.buckets.get('playing')?.has(PLAYER_2.id)).toBe(false);
            expect(mockBroadcaster.emitToPlayer).toHaveBeenCalledTimes(1);
            expect(mockBroadcaster.emitToPlayer).toHaveBeenCalledWith(
                HOST.id,
                'roster-update',
                { canStartGame: true, players: [HOST] } satisfies RosterUpdatePayload
            )
        });

        it('should promote the next oldest player to host when the current host leaves', () => {
            const room = new GamingRoom(HOST.id, ROOM_ID, HOST.name, mockBroadcaster);
            const player3: Player = { id: 'player-3-id', name: 'player-3-name', state: 'waiting' };

            room.join(PLAYER_2.id, PLAYER_2.name);
            room.join(player3.id, player3.name);

            vi.clearAllMocks();

            room.leaveLobby(HOST.id);

            expect(room.host).toBe(PLAYER_2.id);
            expect(mockBroadcaster.emitToPlayer).toHaveBeenCalledTimes(2);
            expect(mockBroadcaster.emitToPlayer).toHaveBeenNthCalledWith(
                1,
                PLAYER_2.id,
                'roster-update',
                { canStartGame: true, players: [PLAYER_2, player3] } satisfies RosterUpdatePayload
            );
            expect(mockBroadcaster.emitToPlayer).toHaveBeenNthCalledWith(
                2,
                player3.id,
                'roster-update',
                { canStartGame: false, players: [PLAYER_2, player3] } satisfies RosterUpdatePayload
            );
        });

        it('should mark the room as empty and set host to null when the last player leaves', () => {
            const room = new GamingRoom(HOST.id, ROOM_ID, HOST.name, mockBroadcaster);

            room.leaveLobby(HOST.id);

            expect(room.host).toBeNull();
            expect(room.empty).toBe(true);
        });
    });

    describe('player movement actions', () => {
        let room: GamingRoom;

        beforeEach(() => {
            vi.useFakeTimers();
            room = new GamingRoom(HOST.id, ROOM_ID, HOST.name, mockBroadcaster);
            vi.clearAllMocks();
        });

        afterEach(() => {
            room.stop();
            vi.useRealTimers();
        });

        it('should ignore movement actions when the player is not in the playing bucket', () => {
            room.moveLeft(HOST.id);
            room.moveRight(HOST.id);
            room.rotate(HOST.id);
            room.dropSoft(HOST.id);
            room.dropHard(HOST.id);

            expect(mockBroadcaster.emitToRoom).not.toHaveBeenCalled();
        });

        // TODO cette suite de tests avec tous les événements est à changer.
        //  tick émet selon un interval, pas à chaque appui du clavier
        it('should broadcast moveLeft when the player is playing', () => {
            room.startGame();

            room.moveLeft(HOST.id);

            expect(mockBroadcaster.emitToRoom).toHaveBeenCalledExactlyOnceWith(
                ROOM_ID,
                'tick',
                { players: [HOST] } as TickPayload
            );
        });
    });
});