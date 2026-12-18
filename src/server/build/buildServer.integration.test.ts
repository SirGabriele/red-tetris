import {afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi} from 'vitest';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildServer} from '@server/build/buildServer.ts';
import {io, type Socket} from 'socket.io-client';
import {registerAllHandlers} from '@server/socket/registerAllHandlers.ts';
import {GamingRoom} from "@server/game/gamingRoom/gamingRoom.ts";
import {logger} from "@server/logger/logger.ts";
import {scoreboardController} from "@server/scoreboard/scoreboard.controller.ts";
import {FRONT_URL} from "@shared/projectConfig.ts";

const indexHtml = '<!doctype html><title>Red Tetris</title>';
let staticRoot: string | undefined;

vi.mock('@fastify/static', async (importOriginal) => {
    const { default: fastifyStatic } = await importOriginal<typeof import('@fastify/static')>();
    const serveFixture: typeof fastifyStatic = (server, options) =>
        fastifyStatic(
            server,
            staticRoot ? { ...options, root: staticRoot } : options
        );

    return { default: serveFixture };
});

vi.mock('@server/socket/registerAllHandlers.ts');

vi.mock('@server/scoreboard/scoreboard.controller.ts', () => ({
    scoreboardController: vi.fn(async () => {}),
}));

describe('buildServer', () => {
    let server: Awaited<ReturnType<typeof buildServer>>;
    let clientSocket: Socket;

    beforeAll(async () => {
        staticRoot = await mkdtemp(join(tmpdir(), 'red-tetris-static-'));
        await writeFile(join(staticRoot, 'index.html'), indexHtml);
    });

    afterAll(async () => {
        if (staticRoot) {
            await rm(staticRoot, { recursive: true, force: true });
        }
    });

    beforeEach(async () => {
        vi.clearAllMocks();
        server = await buildServer({ enableLogger: false });
    });

    afterEach(async () => {
        await server.close();

        if (clientSocket) {
            clientSocket.disconnect();
        }

        vi.restoreAllMocks();
    });

    it('should register scoreboardController', () => {
        expect(scoreboardController).toHaveBeenCalledTimes(1);
    });

    it('should set Vary header and CORS origin only when GET origin matches FRONT_URL', async () => {
        const matchingRes = await server.inject({
            method: 'GET',
            url: '/game',
            headers: { origin: FRONT_URL },
        });

        expect(matchingRes.headers['vary']).toContain('Origin');
        expect(matchingRes.headers['access-control-allow-origin']).toBe(FRONT_URL);

        const otherOriginRes = await server.inject({
            method: 'GET',
            url: '/game',
            headers: { origin: 'http://evil.example.com' },
        });

        expect(otherOriginRes.headers['vary']).toContain('Origin');
        expect(otherOriginRes.headers['access-control-allow-origin']).toBeUndefined();
    });

    it('should not set CORS headers from onRequest hook on non-GET requests', async () => {
        const response = await server.inject({
            method: 'POST',
            url: '/game',
            headers: { origin: FRONT_URL },
        });

        expect(response.headers['access-control-allow-origin']).toBeUndefined();
    });

    it('should serve index.html for unknown routes', async () => {
        const response = await server.inject({
            method: 'GET',
            url: '/game',
        });

        expect(response.statusCode).toBe(200);
        expect(response.headers['content-type']).toContain('text/html');
        expect(response.body).toBe(indexHtml);
    });

    it('should register all handlers when a client connects', async () => {
        const [roomId, playerName] = ['1', 'Jane'];

        clientSocket = await createSocket(roomId, playerName);

        await new Promise<void>((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('Connection timeout')), 2000);

            clientSocket.on('connect', () => {
                clearTimeout(timer);
                resolve();
            });

            clientSocket.on('connect_error', (err) => {
                clearTimeout(timer);
                reject(err);
            });
        });

        expect(clientSocket.connected).toBe(true);
        expect(registerAllHandlers).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({ id: clientSocket.id }),
            expect.any(GamingRoom)
        );

        const [serverSocket] = vi.mocked(registerAllHandlers).mock.calls[0]!;
        const logInfo = vi.spyOn(logger, 'info');

        clientSocket.disconnect();
        await vi.waitFor(() => {
            expect(logInfo).toHaveBeenCalledWith(
                expect.stringContaining(`(${playerName} - ${serverSocket.id}) disconnected.`)
            );
        });
    });

    it('should accept a connection with valid credentials', async () => {
        clientSocket = await createSocket('9999', 'A'.repeat(50));

        await new Promise<void>((resolve, reject) => {
            clientSocket.once('connect', resolve);
            clientSocket.once('connect_error', reject);
        });

        expect(clientSocket.connected).toBe(true);
        expect(registerAllHandlers).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({ id: clientSocket.id }),
            expect.any(GamingRoom)
        );
    });

    it.each([{
        roomId: '0',
        playerName: 'Jane',
        expectedMessage: 'Room Id must be between 1 and 9999',
    }, {
        roomId: '10000',
        playerName: 'Jane',
        expectedMessage: 'Room Id must be between 1 and 9999',
    }, {
        roomId: '1',
        playerName: 'Jane Doe',
        expectedMessage: 'Player name must only contain letters and numbers, up to 50 characters',
    }, {
        roomId: '1',
        playerName: 'A'.repeat(51),
        expectedMessage: 'Player name must only contain letters and numbers, up to 50 characters',
    }
    ])('should reject invalid credentials: roomId=$roomId, playerName=$playerName',
        async ({ roomId, playerName, expectedMessage }) => {
            clientSocket = await createSocket(roomId, playerName);

            const error = await new Promise<Error>((resolve, reject) => {
                clientSocket.once('connect', reject);
                clientSocket.once('connect_error', resolve);
            });

            expect(error.message).toBe(expectedMessage);
            expect(clientSocket.connected).toBe(false);
            expect(registerAllHandlers).not.toHaveBeenCalled();
        },
    );

    async function createSocket(roomId: string, playerName: string) {
        await server.listen({ port: 0, host: '127.0.0.1' });

        const port = (server.server.address() as { port: number }).port;

        return io(`http://127.0.0.1:${port}`, {
            reconnection: false,
            auth: { roomId, playerName },
        });
    }
});
