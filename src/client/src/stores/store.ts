import {create} from 'zustand';
import type {Player, PlayingState} from "@shared/types/player.type.ts";
import type {RTSocket} from "@client/src/types/socket.ts";
import type {ClientToServerEventsKeys, ServerToClientEvents, ServerToClientEventsKeys} from "@shared/socketEvents.ts";
import {type ExtendedError, io, Socket} from "socket.io-client";
import {BACK_URL} from "@shared/projectConfig.ts";
import type {AuthParams} from "@shared/types/authParams.type.ts";

interface StoreState {
    canStartGame: boolean;
    isConnected: boolean;
    playerName: string | null;
    players: ReadonlyArray<Player>;
    roomId: string | null;
    roomState: PlayingState;
    socket: RTSocket | null;
    actions: {
        enterRoom: (roomId: string, playerName: string) => void;
        leaveRoom: () => void;
        reset: () => void;
        setCanStartGame: (canStartGame: boolean) => void;
        setPlayers: (players: ReadonlyArray<Player>) => void;
    },
    // FIXME gemini a dit que dès que emit prendra un payload, le typage va casser. Proposition :
    //  emit: <Event extends ClientToServerEventsKeys>(
    //      channel: Event,
    //      ...args: Parameters<ClientToServerEvents[Event]>
    //  ) => void;
    socketActions: {
        connect: (roomId: string, playerName: string) => void;
        disconnect: () => void;
        emit: (channel: ClientToServerEventsKeys) => void;
        on: <Event extends ServerToClientEventsKeys>(
            channel: Event,
            listener: ServerToClientEvents[Event]
        ) => () => void;
        // TODO ajouter start handler
    };
}

const INITIAL_STATE: Omit<StoreState, 'socketActions' | 'actions'> = {
    canStartGame: false,
    isConnected: false,
    playerName: null,
    players: [],
    roomId: null,
    roomState: 'waiting',
    socket: null,
}

export const useStore = create<StoreState>()((set, get) => ({
    ...INITIAL_STATE,
    actions: {
        enterRoom: (roomId: string, playerName: string) => set({ roomId, playerName, canStartGame: false }),
        leaveRoom: () => get().actions.reset(),
        reset: () => set({ ...INITIAL_STATE }),
        setCanStartGame: (canStartGame: boolean) => set({ canStartGame }),
        setPlayers: (players: ReadonlyArray<Player>) => set({ players }),
    },
    socketActions: {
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
                get().actions.enterRoom(roomId, playerName);

                // socket.emit('join-room');
            });

            socket.on('disconnect', (reason: Socket.DisconnectReason) => {
                console.info('Disconnected from server. Reason:', reason);

                get().actions.reset();
            });

            socket.on('connect_error', (error: ExtendedError) => {
                console.error('Failed to connect:', error.message);

                get().actions.reset();
            });

            // TODO séparer le contenu des data entre roster-update et tick.
            //  roster-update n'a à porter que les id, playerName voire PlayerState.
            //  alors que tick doit contenir les boards par id
            socket.on('roster-update', data => {
                const { canStartGame, players } = data;

                get().actions.setCanStartGame(canStartGame);
                get().actions.setPlayers(players);
            });

            socket.on('tick', _ => {
                console.log('tick');
            });

            set({ socket });
        },
        disconnect: () => {
            const socket = get().socket;

            if (socket) {
                socket.removeAllListeners();
                socket.disconnect();
            }

            get().actions.reset();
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

export const useStoreActions = () => useStore((state) => state.actions);
export const useStoreCanStartGame = () => useStore((state) => state.canStartGame);
export const useStoreIsConnected = () => useStore((state) => state.isConnected);
export const useStorePlayerName = () => useStore((state) => state.playerName);
export const useStoreRoomId = () => useStore((state) => state.roomId);
export const useStoreRoomState = () => useStore((state) => state.roomState);
export const useStoreSocketActions = () => useStore((state) => state.socketActions);