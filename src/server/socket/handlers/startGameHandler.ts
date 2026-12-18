import {RTSocket} from "@server/socket/socket.types.ts";
import {GamingRoom} from "@server/game/gamingRoom/gamingRoom.ts";

export function startGameHandler(socket: RTSocket, room: GamingRoom) {
    socket.on('start-game', () => {
        room.startGame();
    });
}