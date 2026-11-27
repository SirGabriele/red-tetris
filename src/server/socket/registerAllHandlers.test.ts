import {beforeEach, describe, expect, it, vi} from "vitest";
import {RTSocket} from "@server/socket/socket.types.ts";
import {registerAllHandlers} from "@server/socket/registerAllHandlers.ts";
import {moveLeftHandler} from "@server/socket/handlers/moveLeftHandler.ts";
import {moveRightHandler} from "@server/socket/handlers/moveRightHandler.ts";
import {rotateHandler} from "@server/socket/handlers/rotateHandler.ts";
import {dropSoftHandler} from "@server/socket/handlers/dropSoftHandler.ts";
import {dropHardHandler} from "@server/socket/handlers/dropHardHandler.ts";
import {GamingRoom} from "@server/game/gamingRoom/gamingRoom.ts";
import {SocketBroadcaster} from "@server/game/gamingRoom/socketBroadcaster.ts";
import {mock, mockReset} from "vitest-mock-extended";

vi.mock('@server/socket/handlers/moveLeftHandler.ts');
vi.mock('@server/socket/handlers/moveRightHandler.ts');
vi.mock('@server/socket/handlers/rotateHandler.ts');
vi.mock('@server/socket/handlers/dropSoftHandler.ts');
vi.mock('@server/socket/handlers/dropHardHandler.ts');

describe('registerAllHandlers', () => {
    let mockSocket = mock<RTSocket>();
    let mockRoom = mock<GamingRoom>();
    let mockBroadcaster = mock<SocketBroadcaster>();

    beforeEach(() => {
        vi.clearAllMocks();
        mockReset(mockSocket);
        mockReset(mockRoom);
        mockReset(mockBroadcaster);
    });

    it('should invoke all registered event handlers with correct arguments', () => {
        registerAllHandlers(mockSocket, mockRoom);

        expect(moveLeftHandler).toHaveBeenCalledWith(mockSocket, mockRoom);
        expect(moveRightHandler).toHaveBeenCalledWith(mockSocket, mockRoom);
        expect(rotateHandler).toHaveBeenCalledWith(mockSocket, mockRoom);
        expect(dropSoftHandler).toHaveBeenCalledWith(mockSocket, mockRoom);
        expect(dropHardHandler).toHaveBeenCalledWith(mockSocket, mockRoom);
    });
});