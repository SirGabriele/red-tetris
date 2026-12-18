import {act, cleanup, fireEvent, render, screen, within} from '@testing-library/react'
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest'

import App from '@client/src/App.tsx'
import {SCOREBOARD_PAGE_SIZE} from '@shared/http/dto/scoreboard.dto.ts'
import {ROUTES} from "@client/src/routes.ts";

vi.mock('@client/src/pages/scoreboard/scoreboard.api.ts', () => ({
    fetchScoreboard: vi.fn().mockResolvedValue({
        scores: [],
        currentPage: 1,
        totalPages: 0,
        pageSize: SCOREBOARD_PAGE_SIZE,
    }),
}));

beforeEach(() => {
    cleanup()
    window.history.pushState({}, '', ROUTES.HOME)
})

afterEach(() => {
    vi.unstubAllGlobals()
})

describe('App', () => {
    it('should display home page on root route', () => {
        render(<App/>)

        expect(within(screen.getByRole('main')).getByRole('heading', { name: 'RED TETRIS' })).toBeInTheDocument()
    })

    it('should display form page on /game', () => {
        window.history.pushState({}, '', ROUTES.FORM)

        render(<App/>)

        expect(within(screen.getByRole('main')).getByRole('heading', { name: 'JOIN ROOM' })).toBeInTheDocument()
    })

    it('should navigate to the form when "Play now" is clicked', () => {
        render(<App/>)

        const main = within(screen.getByRole('main'))
        fireEvent.click(main.getByRole('button', { name: 'Play now' }))

        expect(window.location.pathname).toBe(ROUTES.FORM)
        expect(main.getByRole('heading', { name: 'JOIN ROOM' })).toBeInTheDocument()
    })

    it('should display the scoreboard on /scoreboard', async () => {
        window.history.pushState({}, '', ROUTES.SCOREBOARD)

        await act(async () => {
            render(<App/>)
        })

        expect(within(screen.getByRole('main')).getByRole('heading', { name: 'SCORE BOARD' })).toBeInTheDocument()
    })

    it('should redirect unknown route to home', async () => {
        window.history.pushState({}, '', '/unknown')

        render(<App/>)

        expect(await within(screen.getByRole('main')).findByRole('heading', { name: 'RED TETRIS' })).toBeInTheDocument()
        expect(window.location.pathname).toBe(ROUTES.HOME)
    })
})
