import {useCallback, useEffect, useState} from "react";
import {type ClientToServerEventsKeys, type ServerToClientEvents} from "@shared/socketEvents.ts";
import TetrisBoard from "@client/src/pages/game/components/TetrisBoard.tsx";
import {useSocketActions} from "@client/src/stores/socket.store.ts";
import ButtonComponent from "@client/src/components/ButtonComponent.tsx";
import {Navigate} from "react-router-dom";
import {ROUTES} from "@client/src/routes.ts";

const CODE_TO_CHANNEL: Record<string, ClientToServerEventsKeys> = {
    ArrowLeft: 'move-left',
    ArrowRight: 'move-right',
    ArrowUp: 'rotate',
    ArrowDown: 'drop-soft',
    Space: "drop-hard",
} as const;

export default function GameComponent() {
    const { emit } = useStoreSocketActions();
    const isConnected = useStoreIsConnected();
    const canStartGame = useStoreCanStartGame();
    const roomState = useStoreRoomState();

    const [opponents] = useState<number[]>([]);

    const boardSize = opponents.length <= 2 ? 'normal' : 'small';

    const tickHandler = useCallback<ServerToClientEvents['tick']>(data => {
        console.log('tickHandler', data);
    }, []);

    const newPlayerJoinHandler = useCallback<ServerToClientEvents['roster-update']>(data => {
        console.log('newPlayerJoinHandler', data);
        setCanStartGame(data.canStartGame);
    }, []);

    function addOpponent() {
        setOpponents([...opponents, opponents.length]);
    }

    function removeOpponent() {
        setOpponents(prev => prev.slice(0, -1));
    }

    function startGame() {
        emit('start-game');
    }

    function leaveLobby() {
        emit('leave-lobby');
    }

    useEffect(() => {
        function handleKeyDown(event: KeyboardEvent) {
            // If the pressed key is not used in the game, we do not do anything and let the event propagate so that
            // the browser can keep its default behaviour.
            if (!(event.code in CODE_TO_CHANNEL)
                || event.shiftKey
                || event.ctrlKey
                || event.altKey
                || event.metaKey) {
                return;
            }

            // Prevent browser scrolling on arrow key press
            event.preventDefault();

            const channel = CODE_TO_CHANNEL[event.code];

            emit(channel);
        }

        window.addEventListener('keydown', handleKeyDown);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        }
    }, [emit]);

    /**
     * Redirects a non-connected user to the form component.
     */
    if (!isConnected) {
        return <Navigate to={ROUTES.HOME} replace/>
    }

    return (
        <main className='flex w-full'>
            <div className='flex flex-col gap-2 flex-2 justify-center items-center  '>
                <TetrisBoard size='normal' name='You'/>
                <div className='flex gap-2'>
                    {
                        !isGameInProgress && canStartGame && <ButtonComponent label='Start game' onClick={startGame}/>
                    }
                    <ButtonComponent label='Leave lobby' onClick={leaveLobby}/>
                </div>
            </div>

            <div className={`flex-3 grid gap-2 ${opponents.length === 1
                ? 'grid-cols-1 justify-items-center'
                : opponents.length === 2
                    ? 'grid-cols-2'
                    : 'grid-cols-3'} content-center mt-1`}>
                <h2 className='col-span-3 text-center align-text-bottom'>
                    <span
                        className="text-(--accent)">{opponents.length === 0 ? 'No' : opponents.length}</span>&nbsp;opponent{opponents.length > 1 ? 's' : ''}
                </h2>
                {opponents.slice(0, 6).map((opponent) => (
                    <div key={opponent}>
                        <TetrisBoard size={boardSize} name={`Opponent ${opponents.indexOf(opponent) + 1}`}/>
                    </div>
                ))}
            </div>
        </main>
    )
}