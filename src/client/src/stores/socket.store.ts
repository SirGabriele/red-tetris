import {create} from 'zustand';
import type {RTSocket} from "@client/src/types/socket.ts";
import {type ExtendedError, io, Socket} from "socket.io-client";
import {BACK_URL} from "@shared/projectConfig.ts";
import {
    type ClientToServerEventsKeys,
    type ServerToClientEvents,
    type ServerToClientEventsKeys
} from "@shared/socketEvents";
import type {AuthParams} from "@shared/types/authParams.type.ts";

interface SocketState {
    socket: RTSocket | null;
    isConnected: boolean;
    actions: SocketActions;
}

// FIXME gemini a dit que dès que emit prendra un payload, le typage va casser. Proposition :
//  emit: <Event extends ClientToServerEventsKeys>(
//      channel: Event,
//      ...args: Parameters<ClientToServerEvents[Event]>
//  ) => void;
interface SocketActions {
    connect: (roomId: string, playerName: string) => void;
    disconnect: () => void;
    emit: (channel: ClientToServerEventsKeys) => void;
    on: <Event extends ServerToClientEventsKeys>(
        channel: Event,
        listener: ServerToClientEvents[Event]
    ) => () => void;
    // TODO ajouter start et stop handlers
}

const INITIAL_STATE: Omit<SocketState, 'actions'> = {
    socket: null,
    isConnected: false,
}

export const useGameSocket = create<SocketState>()((set, get) => ({
    ...INITIAL_STATE,
    actions: {
        connect: (roomId: string, playerName: string) => {
            // Clean up any existing connection before opening a new one
            const existingSocket = get().socket;

            if (existingSocket) {
                existingSocket.removeAllListeners();
                existingSocket.disconnect();
            }

            const socket: RTSocket = io(BACK_URL, {
                reconnection: false,
                auth: { roomId, playerName } satisfies AuthParams
            });

            socket.on('connect', () => {
                console.log('Connected to server');

                set({ isConnected: true });

                // socket.emit('join-room');
            });

            socket.on('disconnect', (reason: Socket.DisconnectReason) => {
                console.info('Disconnected from server. Reason:', reason);

                set({ ...INITIAL_STATE });
            });

            socket.on('connect_error', (error: ExtendedError) => {
                console.error('Failed to connect:', error.message);

                set({ ...INITIAL_STATE });
            });

            // TODO pourquoi avoir ce set ici et pas dans on connect?
            set({ socket });
        },
        disconnect: () => {
            const socket = get().socket;

            if (socket) {
                socket.removeAllListeners();
                socket.disconnect();
            }

            // TODO est-ce nécessaire? onDisconnect fait déjà ça normalement
            // set({ socket: null, isConnected: false, roomId: null });
        },
        emit: (channel) => {
            const socket = get().socket;

            if (!socket?.connected) {
                return;
            }

            socket.emit(channel);
        },
        on: (channel: ServerToClientEventsKeys, listener: ServerToClientEvents[typeof channel]) => {
            const socket = get().socket;

            socket?.on(channel, listener);

            return () => {
                socket?.off(channel, listener);
            }
        }
    }
}));

export const useSocketIsConnected = () => useGameSocket((state) => state.isConnected);
export const useSocketActions = () => useGameSocket((state) => state.actions);