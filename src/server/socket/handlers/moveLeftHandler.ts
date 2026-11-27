import {RTSocket} from "@server/socket/socket.types.ts";
import {GamingRoom} from "@server/game/gamingRoom/gamingRoom.ts";

export function moveLeftHandler(socket: RTSocket, room: GamingRoom) {
    socket.on('move-left', () => {
        room.moveLeft(socket.id);
    });
}