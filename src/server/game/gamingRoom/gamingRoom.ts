import {IGamingRoom} from "@server/game/gamingRoom/gamingRoom.types.ts";
import {ServerToClientEvents} from "@shared/socketEvents.ts";
import {SocketBroadcaster} from "@server/game/gamingRoom/socketBroadcaster.ts";
import {DEFAULT_TICK_RATE} from "@shared/projectConfig.ts";
import {Player, PlayerState} from "@shared/types/player.type.ts";

const MIN_PLAYERS_TO_START = 1;

export class GamingRoom implements IGamingRoom {
    /**
     * The id of the room.
     */
    readonly #roomID: string;

    /**
     * The service that handle communications from the server to clients.
     */
    readonly #broadcaster: SocketBroadcaster;

    /**
     * Map of waiting and playing players.
     */
    readonly #buckets: Map<PlayerState, Set<string>>;

    /**
     * This map is used to track all players in the room.
     * By definition a map keep insertion order. This behaviour is important in order to apply the host swap logic.
     * The host of the game is the player who joined the longest time ago, at index 0.
     */
    readonly #players: Map<string, Player>;

    #tickInterval: NodeJS.Timeout | null;

    constructor(host: string, roomID: string, playerName: string, broadcaster: SocketBroadcaster) {
        this.#roomID = roomID;
        this.#players = new Map();
        this.#broadcaster = broadcaster;
        this.#buckets = new Map<PlayerState, Set<string>>([
            ['waiting', new Set()],
            ['playing', new Set()]
        ]);
        this.#tickInterval = null;

        this.join(host, playerName);
    }

    get host(): IGamingRoom['host'] {
        const [first] = this.#players.keys();
        return first ?? null;
    }

    get buckets(): IGamingRoom['buckets'] {
        return this.#buckets;
    }

    get totalPlayers(): number {
        return this.#players.size;
    }

    get empty(): boolean {
        return this.totalPlayers === 0;
    }

    /**
     * Makes a new player join the room. The new player is added to the list of all players and placed by default
     * in the waiting list.
     */
    join(id: string, playerName: string): void {
        if (this.#players.has(id)) {
            return;
        }

        const waitingState: PlayerState = 'waiting';

        this.#setState(id, waitingState);

        this.#players.set(id, {
            id: id,
            name: playerName,
            state: waitingState
        });

        this.#broadcaster.emitCustomDataToEachPlayers(this.#players.keys(), 'new-player-join', this.#newPlayerJoinDataBuilder);

        // TODO gérer les % 2 pour laisser l'host savoir qu'il peut lancer une partie
    }

    // TODO stopper la partie si le dernier joueur quitte
    leave(id: string): void {
        this.#unregisterPlayer(id);
        this.#unregisterFromBuckets(id);

        this.#broadcaster.emitCustomDataToEachPlayers(this.#players.keys(), 'new-player-join', this.#newPlayerJoinDataBuilder);
    }

    start(): void {
        if (this.#tickInterval) {
            return;
        }

        this.#tickInterval = setInterval(() => {
            this.#tick();
        }, DEFAULT_TICK_RATE);
        this.#moveAllPlayersInPlayingBucket();
    }

    stop(): void {
        if (!this.#tickInterval) {
            return;
        }

        clearInterval(this.#tickInterval);
        this.#tickInterval = null;
        this.#moveAllPlayersInWaitingBucket();
    }

    // TODO ces fonctions de mouvements pourraient être déplacées dans une classe qui gère la partie/le board
    moveLeft(id: string): void {
        if (!this.#isPlaying(id)) {
            return;
        }

        this.#broadcaster.emitToRoom(this.#roomID, 'tick', `${id} moved left`)
    }

    moveRight(id: string): void {
        if (!this.#isPlaying(id)) {
            return;
        }

        this.#broadcaster.emitToRoom(this.#roomID, 'tick', `${id} moved right`)
    }

    rotate(id: string): void {
        if (!this.#isPlaying(id)) {
            return;
        }

        this.#broadcaster.emitToRoom(this.#roomID, 'tick', `${id} rotated`)
    }

    dropSoft(id: string): void {
        if (!this.#isPlaying(id)) {
            return;
        }

        this.#broadcaster.emitToRoom(this.#roomID, 'tick', `${id} drop soft`)
    }

    dropHard(id: string): void {
        if (!this.#isPlaying(id)) {
            return;
        }

        this.#broadcaster.emitToRoom(this.#roomID, 'tick', `${id} drop hard`)
    }

    /**
     * Sets the state of a player. If they are in another state, they are first removed from it.
     *
     * @param id    The player's id
     * @param state The new player's state
     */
    #setState(id: string, state: PlayerState): void {
        this.#unregisterFromBuckets(id);

        this.#buckets.get(state)?.add(id);
    }

    /**
     * Removes a player from the bucket lists.
     */
    #unregisterFromBuckets(id: string): void {
        for (const set of this.#buckets.values()) {
            set.delete(id);
        }
    }

    /**
     * Removes the player from the list of all players in this room.
     */
    #unregisterPlayer(id: string): void {
        this.#players.delete(id);
    }

    /**
     * Sends data to all players in the room at a specific tick rate.
     */
    #tick(): void {
        this.#broadcaster.emitToRoom(this.#roomID, 'tick', 'game is refreshed')
    }

    /**
     * Builds the data that is sent to a client when event `new-player-join` is fired.
     */
    #newPlayerJoinDataBuilder = (id: string): Parameters<ServerToClientEvents['new-player-join']> => [
        { canStartGame: this.#canStartGame(id) }
    ];

    /**
     * Returns true if the player can start a game. False otherwise.
     * To start a game, the player must be host and the amount of players must be greater than MIN_PLAYERS_TO_START.
     */
    #canStartGame(id: string): boolean {
        return this.#isHost(id) && this.totalPlayers >= MIN_PLAYERS_TO_START;
    }

    /**
     * Returns true if the player is the room's host. False otherwise.
     */
    #isHost(id: string): boolean {
        return this.host === id;
    }

    /**
     * Returns true if the player is currently in the playing bucket. False otherwise.
     */
    #isPlaying(id: string): boolean {
        return this.#buckets.get('playing')?.has(id) ?? false;
    }

    #moveAllPlayersInPlayingBucket(): void {
        for (const id of this.#buckets.get('waiting') ?? []) {
            this.#setState(id, 'playing');
        }
    }

    #moveAllPlayersInWaitingBucket(): void {
        for (const id of this.#buckets.get('playing') ?? []) {
            this.#setState(id, 'waiting');
        }
    }
}