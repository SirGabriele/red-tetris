import {useEffect} from "react";
import RegisterForm from "@client/src/pages/game/components/RegisterForm.tsx";
import GameComponent from "@client/src/pages/game/components/GameComponent.tsx";
import {useSocketActions, useSocketIsConnected} from "@client/src/stores/socket.store.ts";
import {useGamePlayerName, useGameRoomId} from "@client/src/stores/game.store.ts";
import {useNavigate} from "react-router-dom";
import {getGameRoomRoute, ROUTES} from "@client/src/routes.ts";

export default function GamePage() {
    const connectedRoomId = useGameRoomId();
    const playerName = useGamePlayerName();

    const isConnected = useSocketIsConnected();
    const { connect, disconnect } = useSocketActions();

    const navigate = useNavigate();

    function submit(roomId: string, playerName: string): void {
        connect(roomId, playerName);
    }

    // Disconnect only when actually leaving the '/game' route
    useEffect(() => {
        return () => {
            if (!window.location.pathname.startsWith(ROUTES.GAME)) {
                disconnect();
            }
        };
    }, [disconnect]);

    useEffect(() => {
        if (isConnected && connectedRoomId && playerName) {
            navigate(getGameRoomRoute(connectedRoomId, playerName), { replace: true });
        } else if (!isConnected) {
            navigate(ROUTES.GAME, { replace: true });
        }
    }, [isConnected, connectedRoomId, navigate]);

    return (
        <div className='flex flex-1'>
            {isConnected
                ? <GameComponent/>
                : <RegisterForm onSubmit={submit}/>}
        </div>
    )
}