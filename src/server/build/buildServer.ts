import fastify from "fastify";
import fastifyStatic from '@fastify/static'
import {Server} from 'socket.io';
import {RTServer} from "@server/socket/socket.types.ts";
import {registerAllHandlers} from "@server/socket/registerAllHandlers.ts";
import {validateConnection} from "@server/socket/middleware/auth.validation.ts";
import path from "node:path";
import {FRONT_URL} from "@shared/projectConfig.ts";
import {scoreboardController} from "@server/scoreboard/scoreboard.controller.ts";
import {GamingRoom} from "@server/game/gamingRoom/gamingRoom.ts";
import {SocketBroadcaster} from "@server/game/gamingRoom/socketBroadcaster.ts";
import {logger} from "@server/logger/logger.ts";

/**
 * Builds the server and register routes.
 *
 * @param options Server options.
 */
export async function buildServer(options: { enableLogger: boolean }) {
    const server = fastify({
        loggerInstance: logger
    });

    logger.level = options.enableLogger ? 'info' : 'silent';

    server.addHook('onRequest', async (request, reply) => {
        if (request.method === 'GET') {
            reply.header('Vary', 'Origin');
            if (request.headers.origin === FRONT_URL) {
                reply.header('Access-Control-Allow-Origin', FRONT_URL);
            }
        }
    });

    server.register(fastifyStatic, {
        root: path.resolve(import.meta.dirname, '../../client/dist'),
        prefix: '/'
    });
    server.register(scoreboardController);

    const io: RTServer = new Server(server.server, {
        cors: {
            origin: FRONT_URL,
            methods: ['GET', 'POST']
        }
    });

    server.setNotFoundHandler((_, reply) => {
        reply.sendFile('index.html')
    })

    // Register a middleware that ensures the request contains valid roomId and playerName to allow any connection
    io.use(validateConnection);

    server.addHook('preClose', (done) => {
        io.local.disconnectSockets(true);
        done();
    });

    // Store one GamingRoom instance per roomId
    const gamingRooms = new Map<string, GamingRoom>();
    const broadcaster = new SocketBroadcaster(io);

    io.on('connection', (socket) => {
        const { roomId: roomId, playerName } = socket.data;

        socket.join(roomId);

        logger.info(`(${playerName} - ${socket.id}) connected. User joins room ${roomId}.`);

        // Get existing GamingRoom or create a new one with this socket as host
        let gamingRoom = gamingRooms.get(roomId);

        // If no GamingRoom has been created for this roomId, creates a new one.
        // Otherwise, joins the already existing room.
        if (!gamingRoom) {
            gamingRoom = new GamingRoom(socket.id, roomId, playerName, broadcaster);
            gamingRooms.set(roomId, gamingRoom);
        } else {
            gamingRoom.join(socket.id, playerName);
        }

        registerAllHandlers(socket, gamingRoom);

        socket.on('disconnect', (reason) => {
            logger.info(`(${playerName} - ${socket.id}) disconnected. Reason : ${reason}`);

            gamingRoom.leaveLobby(socket.id);

            if (gamingRoom.empty) {
                logger.info(`Room ${roomId} is empty. It is destroyed.`)
                gamingRoom.stop();
                gamingRooms.delete(roomId);
            }
        });
    });

    return server;
}
