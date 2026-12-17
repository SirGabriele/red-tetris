import {cleanup, fireEvent, render, screen} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import GamePage from './GamePage';
import {useGameSocketActions, useGameSocketConnected} from "@client/src/stores/gameSocket.store";

vi.mock('@client/src/pages/game/components/RegisterForm.tsx', () => ({
    default: ({ onSubmit }: { onSubmit: (roomId: string, playerName: string) => void }) => (
        <button
            data-testid="mock-register-form"
            onClick={() => onSubmit('room-id', 'player-name')}
        />
    )
}));

vi.mock('@client/src/stores/gameSocket.store', () => ({
    useGameSocketConnected: vi.fn(),
    useGameSocketActions: vi.fn(),
}));

vi.mock('@client/src/pages/game/components/GameComponent.tsx', () => ({
    default: () => <div data-testid="mock-game-component"/>
}));

describe('GamePage', () => {
    const connectMock = vi.fn();
    const disconnectMock = vi.fn();

    beforeEach(() => {
        vi.clearAllMocks();
        vi.mocked(useGameSocketConnected).mockReturnValue(false);
        vi.mocked(useGameSocketActions).mockReturnValue({
            connect: connectMock,
            disconnect: disconnectMock,
        } as unknown as ReturnType<typeof useGameSocketActions>);
    });

    afterEach(() => {
        cleanup();
    })

    it('should initially render RegisterForm', () => {
        render(<GamePage/>);

        expect(screen.getByTestId('mock-register-form')).toBeInTheDocument();
        expect(screen.queryByTestId('mock-game-component')).not.toBeInTheDocument();
    });

    it('renders GameComponent when connected', () => {
        vi.mocked(useGameSocketConnected).mockReturnValue(true);

        render(<GamePage/>);

        expect(screen.getByTestId('mock-game-component')).toBeInTheDocument();
        expect(screen.queryByTestId('mock-register-form')).not.toBeInTheDocument();
    });

    it('re-renders RegisterForm when disconnected', () => {
        vi.mocked(useGameSocketConnected).mockReturnValue(true);

        const { rerender } = render(<GamePage />);

        expect(screen.getByTestId('mock-game-component')).toBeInTheDocument();
        expect(screen.queryByTestId('mock-register-form')).not.toBeInTheDocument();

        vi.mocked(useGameSocketConnected).mockReturnValue(false);

        rerender(<GamePage />);

        expect(screen.getByTestId('mock-register-form')).toBeInTheDocument();
        expect(screen.queryByTestId('mock-game-component')).not.toBeInTheDocument();
    });

    it('calls connect with roomID and playerName when RegisterForm submits', () => {
        render(<GamePage/>);

        fireEvent.click(screen.getByTestId('mock-register-form'));

        expect(connectMock).toHaveBeenCalledExactlyOnceWith('room-id', 'player-name');
    });

    it('calls disconnect when GamePage unmounts', () => {
        const { unmount } = render(<GamePage/>);

        unmount();

        expect(disconnectMock).toHaveBeenCalledOnce();
    });
});