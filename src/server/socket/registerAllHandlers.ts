import {RTSocket} from "@server/socket/socket.types.ts";
import {moveLeftHandler} from "@server/socket/handlers/moveLeftHandler.ts";
import {GamingRoom} from "@server/game/gamingRoom/gamingRoom.ts";
import {rotateHandler} from "@server/socket/handlers/rotateHandler.ts";
import {moveRightHandler} from "@server/socket/handlers/moveRightHandler.ts";
import {dropSoftHandler} from "@server/socket/handlers/dropSoftHandler.ts";
import {dropHardHandler} from "@server/socket/handlers/dropHardHandler.ts";

export function registerAllHandlers(socket: RTSocket, room: GamingRoom) {
    moveLeftHandler(socket, room);
    moveRightHandler(socket, room);
    rotateHandler(socket, room);
    dropSoftHandler(socket, room);
    dropHardHandler(socket, room);
}