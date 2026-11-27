import {RTSocket} from "@server/socket/socket.types.ts";
import {GamingRoom} from "@server/game/gamingRoom/gamingRoom.ts";

export function rotateHandler(socket: RTSocket, room: GamingRoom) {
    socket.on('rotate', () => {
        room.rotate(socket.id);
    });
}