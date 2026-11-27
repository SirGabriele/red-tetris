import fastify from "fastify";
import fastifyStatic from '@fastify/static'
import {Server} from 'socket.io';
import {RTServer} from "@server/socket/socket.types.ts";
import {registerAllHandlers} from "@server/socket/registerAllHandlers.ts";
import {validateConnection} from "@server/socket/middleware/auth.validation.ts";
import path from "node:path";
import {FRONT_URL} from "@shared/projectConfig.ts";
import {scoreboardController} from "@server/scoreboard/scoreboard.controller.ts";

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

    // Register a middleware that ensures the request contains valid roomID and playerName to allow any connection
    io.use(validateConnection);

    server.addHook('preClose', (done) => {
        io.local.disconnectSockets(true);
        done();
    });

    io.on('connection', (socket) => {
        socket.data.log = server.log.child({
            socketID: socket.id,
            roomID: socket.data.roomID,
            playerName: socket.data.playerName
        });
        logger.info(`User ${playerName} connected.`);

        registerAllHandlers(io, socket);

        socket.on('disconnect', (reason) => {
            socket.data.log.info(`User ${socket.id} disconnected from room. Reason: ${reason}`);
            logger.info(`User ${playerName} disconnected. Reason: ${reason}`);
        });
    });

    return server;
}
