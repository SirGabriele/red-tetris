import {RTSocket} from "@server/socket/socket.types.ts";
import {GamingRoom} from "@server/game/gamingRoom/gamingRoom.ts";

export function moveRightHandler(socket: RTSocket, room: GamingRoom) {
    socket.on('move-right', () => {
        room.moveRight(socket.id);
    });
}