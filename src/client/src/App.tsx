import {BrowserRouter, Navigate, Route, Routes} from 'react-router-dom'
import Layout from "@client/src/components/layout/Layout.tsx";
import HomePage from "@client/src/pages/home/HomePage.tsx";
import GamePage from "@client/src/pages/game/GamePage.tsx";
import ScoreboardPage from "@client/src/pages/scoreboard/ScoreboardPage.tsx";
import {ROUTES, ROUTE_PATTERNS} from "@shared/utils/routesUtils.ts";

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route element={<Layout/>}>
                    <Route path={ROUTES.HOME} element={<HomePage/>}/>
                    <Route path={ROUTE_PATTERNS.GAME} element={<GamePage/>}/>
                    <Route path={ROUTES.SCOREBOARD} element={<ScoreboardPage/>}/>

                    <Route path="*" element={<Navigate to={ROUTES.HOME} replace/>}/>
                </Route>
            </Routes>
        </BrowserRouter>
    )
}