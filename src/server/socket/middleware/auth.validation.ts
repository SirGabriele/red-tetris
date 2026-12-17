import {RTSocket} from "@server/socket/socket.types.ts";
import {PLAYER_NAME_PATTERN_REGEXP, ROOM_ID_PATTERN_REGEXP} from "@shared/utils/regexPatterns.ts";
import {Socket} from "socket.io";
import {AuthParams} from "@shared/types/authParams.type.ts";

function attachDataToSocket(socket: Socket, roomId: string, playerName: string) {
    socket.data.roomId = roomId;
    socket.data.playerName = playerName;
}

export function validateConnection(
    socket: RTSocket,
    next: (err?: Error) => void
) {
    // Narrows the native type of auth `{[p: string]: any}` to math our custom params.
    const { roomId, playerName }: AuthParams = socket.handshake.auth as AuthParams;

    if (typeof roomId !== "string" || !ROOM_ID_PATTERN_REGEXP.test(roomId)) {
        return next(new Error("Room Id must be between 1 and 9999"));
    }

    if (typeof playerName !== "string" || !PLAYER_NAME_PATTERN_REGEXP.test(playerName)) {
        return next(new Error("Player name must only contain letters and numbers, up to 50 characters"));
    }

    attachDataToSocket(socket, roomId, playerName);

    next();
}