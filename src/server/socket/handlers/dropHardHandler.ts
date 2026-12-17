import {RTSocket} from "@server/socket/socket.types.ts";
import {GamingRoom} from "@server/game/gamingRoom/gamingRoom.ts";

export function dropHardHandler(socket: RTSocket, room: GamingRoom) {
    socket.on('drop-hard', () => {
        room.dropHard(socket.id);
    });
}