import {create} from 'zustand';
import type {RTSocket} from "@client/src/types/socket.ts";
import {type ExtendedError, io, Socket} from "socket.io-client";
import {BACK_URL} from "@shared/projectConfig.ts";
import {
    type ClientToServerEventsKeys,
    type ServerToClientEvents,
    type ServerToClientEventsKeys
} from "@shared/socketEvents";

interface GameSocketState {
    socket: RTSocket | null;
    isConnected: boolean;
    roomID: string | null;
    error: string | null;
    actions: GameSocketActions;
}

// FIXME gemini a dit que dès que emit prendra un payload, le typage va casser. Proposition :
//  emit: <Event extends ClientToServerEventsKeys>(
//      channel: Event,
//      ...args: Parameters<ClientToServerEvents[Event]>
//  ) => void;
interface GameSocketActions {
    connect: (roomID: string, playerName: string) => void;
    disconnect: () => void;
    emit: (channel: ClientToServerEventsKeys) => void;
    on: <Event extends ServerToClientEventsKeys>(
        channel: Event,
        listener: ServerToClientEvents[Event]
    ) => () => void;
}

export const useGameSocket = create<GameSocketState>()((set, get) => ({
    socket: null,
    isConnected: false,
    roomID: null,
    error: null,
    actions: {
        connect: (roomID: string, playerName: string) => {
            // Clean up any existing connection before opening a new one
            const existingSocket = get().socket;

            if (existingSocket) {
                existingSocket.removeAllListeners();
                existingSocket.disconnect();
            }

            const socket: RTSocket = io(BACK_URL, {
                reconnection: false,
                auth: { roomID, playerName }
            });

            socket.on('connect', () => {
                console.log('Connected to server');

                set({ isConnected: true, error: null });

                socket.emit('join-room');
            });

            socket.on('disconnect', (reason: Socket.DisconnectReason) => {
                console.log('Disconnected from server. Reason:', reason);

                set({ isConnected: false, socket: null, roomID: null });
            });

            socket.on('connect_error', (error: ExtendedError) => {
                console.error('Failed to connect:', error.message);

                set({ isConnected: false, socket: null, roomID: null, error: error.message });
            });

            set({socket, roomID, error: null});
        },
        disconnect: () => {
            const socket = get().socket;

            if (socket) {
                socket.removeAllListeners();
                socket.disconnect();
            }

            set({ socket: null, isConnected: false, roomID: null });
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

export const useGameSocketConnected = () => useGameSocket((state) => state.isConnected);
export const useGameSocketActions = () => useGameSocket((state) => state.actions);