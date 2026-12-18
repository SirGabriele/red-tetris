import {RTSocket} from "@server/socket/socket.types.ts";
import {GamingRoom} from "@server/game/gamingRoom/gamingRoom.ts";
import {moveLeftHandler} from "@server/socket/handlers/moveLeftHandler.ts";
import {rotateHandler} from "@server/socket/handlers/rotateHandler.ts";
import {moveRightHandler} from "@server/socket/handlers/moveRightHandler.ts";
import {dropSoftHandler} from "@server/socket/handlers/dropSoftHandler.ts";
import {dropHardHandler} from "@server/socket/handlers/dropHardHandler.ts";
import {startGameHandler} from "@server/socket/handlers/startGameHandler.ts";
import {leaveLobbyHandler} from "@server/socket/handlers/leaveLobbyHandler.ts";

export function registerAllHandlers(socket: RTSocket, room: GamingRoom) {
    moveLeftHandler(socket, room);
    moveRightHandler(socket, room);
    rotateHandler(socket, room);
    dropSoftHandler(socket, room);
    dropHardHandler(socket, room);
    startGameHandler(socket, room);
    leaveLobbyHandler(socket, room);
}