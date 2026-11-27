import {useCallback, useEffect, useState} from "react";
import {type ClientToServerEventsKeys, type ServerToClientEvents} from "@shared/socketEvents.ts";
import TetrisBoard from "@client/src/pages/game/components/TetrisBoard.tsx";
import {useGameSocketActions} from "@client/src/stores/gameSocket.store.ts";

const CODE_TO_CHANNEL: Record<string, ClientToServerEventsKeys> = {
    ArrowLeft: 'move-left',
    ArrowRight: 'move-right',
    ArrowUp: 'rotate',
    ArrowDown: 'drop-soft',
    Space: "drop-hard",
} as const;

export default function GameComponent() {
    const { emit, on } = useGameSocketActions();
    const [opponents, setOpponents] = useState<number[]>([]);
    const [canStartGame, setCanStartGame] = useState(false);

    const boardSize = opponents.length <= 2 ? 'normal' : 'small';

    const tickHandler = useCallback<ServerToClientEvents['tick']>(data => {
        console.log('tickHandler', data);
    }, []);

    const newPlayerJoinHandler = useCallback<ServerToClientEvents['new-player-join']>(data => {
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
        console.log('startGame');
    }

    useEffect(() => {
        const offTick = on('tick', tickHandler);
        const offNewPlayerJoin = on('new-player-join', newPlayerJoinHandler)

        return () => {
            offTick();
            offNewPlayerJoin();
        }
    }, [on, tickHandler, newPlayerJoinHandler]);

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

            const channel = CODE_TO_CHANNEL[event.code as keyof typeof CODE_TO_CHANNEL];

            emit(channel);
        }

        window.addEventListener('keydown', handleKeyDown);

        return () => {
            window.removeEventListener('keydown', handleKeyDown);
        }
    }, [emit]);

    return (
        <main className='flex w-full'>
            <div className='flex flex-col flex-2 justify-center items-center  '>
                <TetrisBoard size='normal' name='You'/>
                <div>
                    <button onClick={addOpponent}
                            className=" mt-10 cursor-pointer rounded-md bg-(--accent) px-10 py-4 text-lg font-bold
                            text-white transition hover:bg-(--accent-hover) hover:shadow-(--shadow-red)">
                        Add opponent
                    </button>
                    <button onClick={removeOpponent}
                            className=" mt-10 cursor-pointer rounded-md bg-(--accent) px-10 py-4 text-lg font-bold
                            text-white transition hover:bg-(--accent-hover) hover:shadow-(--shadow-red)">
                        Remove opponent
                    </button>
                    <button onClick={startGame}
                            disabled={!canStartGame}
                            className=" mt-10 cursor-pointer rounded-md bg-(--accent) px-10 py-4 text-lg font-bold
                            text-white transition hover:bg-(--accent-hover) hover:shadow-(--shadow-red)">
                        Start game
                    </button>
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