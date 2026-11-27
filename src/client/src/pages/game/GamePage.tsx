import {useEffect} from "react";
import RegisterForm from "@client/src/pages/game/components/RegisterForm.tsx";
import GameComponent from "@client/src/pages/game/components/GameComponent.tsx";
import {useGameSocketActions, useGameSocketConnected} from "@client/src/stores/gameSocket.store.ts";

export default function GamePage() {
    const isConnected = useGameSocketConnected();
    const { connect, disconnect } = useGameSocketActions();

    function submit(roomID: string, playerName: string): void {
        connect(roomID, playerName);
    }

    // Closes the socket if the user navigates away from this page
    useEffect(() => {
        return () => {
            disconnect();
        };
    }, [disconnect]);

    return (
        <div className="flex flex-1">
            {isConnected
                ? <GameComponent />
                : <RegisterForm onSubmit={submit}/>}
        </div>
    )
}