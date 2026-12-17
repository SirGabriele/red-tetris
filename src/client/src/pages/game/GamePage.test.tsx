import {cleanup, fireEvent, render, screen} from '@testing-library/react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import GamePage from './GamePage';
import {useSocketActions, useSocketIsConnected} from "@client/src/stores/socket.store.ts";

vi.mock('@client/src/pages/game/components/RegisterForm.tsx', () => ({
    default: ({ onSubmit }: { onSubmit: (roomId: string, playerName: string) => void }) => (
        <button
            data-testid="mock-register-form"
            onClick={() => onSubmit('room-id', 'player-name')}
        />
    )
}));

const { mockActions } = vi.hoisted(() => ({
    mockActions: {
        connect: vi.fn(),
        disconnect: vi.fn(),
        emit: vi.fn(),
        on: vi.fn(() => vi.fn()),
    }
}));

vi.mock('@client/src/stores/socket.store', () => ({
    useSocketIsConnected: vi.fn(),
    useSocketActions: vi.fn(() => mockActions),
}));

vi.mock('@client/src/pages/game/components/GameComponent.tsx', () => ({
    default: () => <div data-testid="mock-game-component"/>
}));

describe('GamePage', () => {
    const mockConnect = vi.fn();
    const mockDisconnect = vi.fn();
    const mockEmit = vi.fn();
    const mockOn = vi.fn(() => vi.fn());

    beforeEach(() => {
        vi.clearAllMocks();

        vi.mocked(useSocketIsConnected).mockReturnValue(false);
        vi.mocked(useSocketActions).mockReturnValue({
            connect: mockConnect,
            disconnect: mockDisconnect,
            emit: mockEmit,
            on: mockOn,
        });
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
        vi.mocked(useSocketIsConnected).mockReturnValue(true);

        render(<GamePage/>);

        expect(screen.getByTestId('mock-game-component')).toBeInTheDocument();
        expect(screen.queryByTestId('mock-register-form')).not.toBeInTheDocument();
    });

    it('re-renders RegisterForm when disconnected', () => {
        vi.mocked(useSocketIsConnected).mockReturnValue(true);

        const { rerender } = render(<GamePage />);

        expect(screen.getByTestId('mock-game-component')).toBeInTheDocument();
        expect(screen.queryByTestId('mock-register-form')).not.toBeInTheDocument();

        vi.mocked(useSocketIsConnected).mockReturnValue(false);

        rerender(<GamePage />);

        expect(screen.getByTestId('mock-register-form')).toBeInTheDocument();
        expect(screen.queryByTestId('mock-game-component')).not.toBeInTheDocument();
    });

    it('calls connect with roomID and playerName when RegisterForm submits', () => {
        render(<GamePage/>);

        fireEvent.click(screen.getByTestId('mock-register-form'));

        expect(mockConnect).toHaveBeenCalledExactlyOnceWith('room-id', 'player-name');
    });

    it('calls disconnect when GamePage unmounts', () => {
        const { unmount } = render(<GamePage/>);

        unmount();

        expect(mockDisconnect).toHaveBeenCalledOnce();
    });
});