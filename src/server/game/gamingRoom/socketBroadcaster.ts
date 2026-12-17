import {RTServer} from "@server/socket/socket.types.ts";
import {ServerToClientEvents, ServerToClientEventsKeys} from "@shared/socketEvents.ts";

export class SocketBroadcaster {
    #io:RTServer;

    constructor(io: RTServer) {
        this.#io = io;
    }

    /**
     * Emits data to a specific room. All players connected in said room will receive the data.
     */
    emitToRoom<K extends ServerToClientEventsKeys>(
        roomId: string,
        channel: K,
        ...args: Parameters<ServerToClientEvents[K]>
    ): void {
        this.#io.to(roomId).emit(channel, ...args);
    }

    /**
     * Emits data to a specific player.
     */
    emitToPlayer<K extends ServerToClientEventsKeys>(
        playerId: string,
        channel: K,
        ...args: Parameters<ServerToClientEvents[K]>
    ): void {
        this.#io.to(playerId).emit(channel, ...args);
    }

}