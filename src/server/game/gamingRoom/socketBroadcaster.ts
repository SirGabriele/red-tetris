import {RTServer} from "@server/socket/socket.types.ts";
import {ServerToClientEvents, ServerToClientEventsKeys} from "@shared/socketEvents.ts";

export class SocketBroadcaster {
    #io:RTServer;

    constructor(io: RTServer) {
        this.#io = io;
    }

    emitToRoom<K extends ServerToClientEventsKeys>(
        roomId: string,
        channel: K, ...args: Parameters<ServerToClientEvents[K]>
    ): void {
        this.#io.to(roomId).emit(channel, ...args);
    }

    emitCustomDataToEachPlayers<K extends ServerToClientEventsKeys>(
        allPlayers: Iterable<string>,
        channel: K,
        buildCustomData: (id: string) => Parameters<ServerToClientEvents[K]>
    ): void {
        for (const id of allPlayers) {
            this.#io.to(id).emit(channel, ...buildCustomData(id));
        }
    }

}