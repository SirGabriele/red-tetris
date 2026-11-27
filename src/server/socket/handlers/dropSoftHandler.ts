import {RTSocket} from "@server/socket/socket.types.ts";
import {GamingRoom} from "@server/game/gamingRoom/gamingRoom.ts";

export function dropSoftHandler(socket: RTSocket, room: GamingRoom) {
    socket.on('drop-soft', () => {
        room.dropSoft(socket.id);
    });
}