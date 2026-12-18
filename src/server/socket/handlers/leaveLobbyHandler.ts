import {RTSocket} from "@server/socket/socket.types.ts";
import {GamingRoom} from "@server/game/gamingRoom/gamingRoom.ts";

export function leaveLobbyHandler(socket: RTSocket, room: GamingRoom) {
    socket.on('leave-lobby', () => {
        room.leaveLobby(socket.id);
        socket.disconnect();
    });
}