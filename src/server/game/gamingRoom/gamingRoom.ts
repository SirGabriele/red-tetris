import {IGamingRoom} from "@server/game/gamingRoom/gamingRoom.types.ts";
import {TickPayload} from "@shared/socketEvents.ts";
import {SocketBroadcaster} from "@server/game/gamingRoom/socketBroadcaster.ts";
import {DEFAULT_TICK_RATE} from "@shared/projectConfig.ts";
import {Player, PlayingState} from "@shared/types/player.type.ts";

export class GamingRoom implements IGamingRoom {
    /**
     * The id of the room.
     */
    readonly #roomId: string;

    /**
     * The service that handle communications from the server to clients.
     */
    readonly #broadcaster: SocketBroadcaster;

    /**
     * Map of waiting and playing players.
     */
    readonly #buckets: Map<PlayingState, Set<string>>;

    /**
     * This map is used to track all players in the room.
     * By definition a map keep insertion order. This behaviour is important in order to apply the host swap logic.
     * The host of the game is the player who joined the longest time ago, at index 0.
     */
    readonly #players: Map<string, Player>;

    #tickInterval: NodeJS.Timeout | null;

    #gameState: PlayingState;

    constructor(host: string, roomId: string, playerName: string, broadcaster: SocketBroadcaster) {
        this.#roomId = roomId;
        this.#players = new Map();
        this.#broadcaster = broadcaster;
        this.#buckets = new Map<PlayingState, Set<string>>([
            ['waiting', new Set()],
            ['playing', new Set()]
        ]);
        this.#tickInterval = null;
        this.#gameState = 'waiting';

        this.join(host, playerName);
    }

    get host(): IGamingRoom['host'] {
        const [first] = this.#players.keys();
        return first ?? null;
    }

    get buckets(): IGamingRoom['buckets'] {
        return this.#buckets;
    }

    get empty(): boolean {
        return this.#players.size === 0;
    }

    /**
     * Makes a new player join the room. The new player is added to the list of all players and placed by default
     * in the waiting list.
     */
    join(id: string, playerName: string): void {
        if (this.#players.has(id)) {
            return;
        }

        const waitingState: PlayingState = 'waiting';

        this.#setState(id, waitingState);

        this.#players.set(id, {
            id: id,
            name: playerName,
            state: waitingState
        });

        this.#broadcastRosterUpdate();

        // TODO gérer les % 2 pour laisser l'host savoir qu'il peut lancer une partie
    }

    leaveLobby(id: string): void {
        if (!this.#players.delete(id)) {
            return;
        }

        this.#unregisterFromBuckets(id);

        this.#broadcastRosterUpdate();
    }

    startGame(): void {
        if (this.#tickInterval) {
            return;
        }

        this.#moveAllPlayersInPlayingBucket();

        this.#gameState = 'playing';
        this.#tickInterval = setInterval(
            () => this.#tick(),
            DEFAULT_TICK_RATE
        );
    }

    stop(): void {
        if (!this.#tickInterval) {
            return;
        }

        clearInterval(this.#tickInterval);
        this.#moveAllPlayersInWaitingBucket();

        this.#gameState = 'waiting';
        this.#tickInterval = null;
    }

    // TODO ces fonctions de mouvements pourraient être déplacées dans une classe qui gère la partie/le board
    moveLeft(id: string): void {
        if (!this.#isPlaying(id)) {
            return;
        }

        // TODO enlever cette émission.
        //  Ici il faut mettre à jour l'état du jeu (attention aux fonctions pures)
        this.#broadcaster.emitToRoom(this.#roomId, 'tick', this.#tickDataBuilder())
    }

    moveRight(id: string): void {
        if (!this.#isPlaying(id)) {
            return;
        }

        // TODO enlever cette émission.
        //  Ici il faut mettre à jour l'état du jeu (attention aux fonctions pures)
        this.#broadcaster.emitToRoom(this.#roomId, 'tick', this.#tickDataBuilder())
    }

    rotate(id: string): void {
        if (!this.#isPlaying(id)) {
            return;
        }

        // TODO enlever cette émission.
        //  Ici il faut mettre à jour l'état du jeu (attention aux fonctions pures)
        this.#broadcaster.emitToRoom(this.#roomId, 'tick', this.#tickDataBuilder())
    }

    dropSoft(id: string): void {
        if (!this.#isPlaying(id)) {
            return;
        }

        // TODO enlever cette émission.
        //  Ici il faut mettre à jour l'état du jeu (attention aux fonctions pures)
        this.#broadcaster.emitToRoom(this.#roomId, 'tick', this.#tickDataBuilder())
    }

    dropHard(id: string): void {
        if (!this.#isPlaying(id)) {
            return;
        }

        // TODO enlever cette émission.
        //  Ici il faut mettre à jour l'état du jeu (attention aux fonctions pures)
        this.#broadcaster.emitToRoom(this.#roomId, 'tick', this.#tickDataBuilder())
    }

    /**
     * Sets the state of a player. If they are in another state, they are first removed from it.
     *
     * @param id    The player's id
     * @param state The new player's state
     */
    #setState(id: string, state: PlayingState): void {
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
     * Sends data to all players in the room at a specific tick rate.
     */
    #tick(): void {
        this.#broadcaster.emitToRoom(this.#roomId, 'tick', this.#tickDataBuilder())
    }

    #tickDataBuilder = (): TickPayload => ({
        players: this.#players.values().toArray(),
    });

    /**
     * Returns true if the player can start a game. False otherwise.
     * To start a game, the player must be the host of the room and no game must be in progress.
     */
    #canStartGame(id: string): boolean {
        return this.#isHost(id) && this.#gameState === 'waiting';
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

    #broadcastRosterUpdate(): void {
        const players = [...this.#players.values()];

        for (const id of this.#players.keys()) {
            this.#broadcaster.emitToPlayer(id, 'roster-update', {
                canStartGame: this.#canStartGame(id),
                players,
            });
        }
    }
}