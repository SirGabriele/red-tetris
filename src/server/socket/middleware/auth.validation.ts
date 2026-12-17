import {RTSocket} from "@server/socket/socket.types.ts";
import {PLAYER_NAME_PATTERN_REGEXP, ROOM_ID_PATTERN_REGEXP} from "@shared/utils/regexPatterns.ts";
import {Socket} from "socket.io";

function attachDataToSocket(socket: Socket, roomId: string, playerName: string) {
    socket.data.roomID = roomId;
    socket.data.playerName = playerName;
}

export function validateConnection(
    socket: RTSocket,
    next: (err?: Error) => void
) {
    const { roomId, playerName } = socket.handshake.auth;

    if (typeof roomId !== "string" || !ROOM_ID_PATTERN_REGEXP.test(roomId)) {
        return next(new Error("Room ID must be between 1 and 9999"));
    }

    if (typeof playerName !== "string" || !PLAYER_NAME_PATTERN_REGEXP.test(playerName)) {
        return next(new Error("Player name must only contain letters and numbers, up to 50 characters"));
    }

    attachDataToSocket(socket, roomId, playerName);

    next();
}