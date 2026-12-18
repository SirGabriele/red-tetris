import {useNavigate} from 'react-router-dom'
import {ROUTES} from '@client/src/routes.ts';
import Headline from "@client/src/components/Headline.tsx";
import ButtonComponent from "@client/src/components/ButtonComponent.tsx";

export default function HomePage() {
    const navigate = useNavigate()

    return (
        <section className="mx-auto flex w-full max-w-7xl flex-1 items-center justify-around px-8">
            <div className="flex max-w-xl flex-col">
                <Headline headlineAccented='RED' headline='TETRIS' eyebrow='SIMPLE. TIMELESS. RED.'/>

                <ButtonComponent label='Play now' onClick={() => navigate(ROUTES.FORM)}/>
            </div>

            <div className=" flex h-130 w-90 items-center justify-center rounded-md border
                 border-(--accent)/40 bg-black/30 shadow-[0_0_50px_rgba(255,45,45,0.12)]">
                <span className="font-mono text-(--text-muted)">
                    Tetris preview
                </span>
            </div>
        </section>
    )
}