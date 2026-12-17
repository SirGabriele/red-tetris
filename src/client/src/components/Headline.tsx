type HeadlineProps = {
    headlineAccented: string;
    headline: string;
    eyebrow: string;
}

export default function Headline({ headlineAccented, headline, eyebrow }: HeadlineProps) {
    return (
        <div>
            <p className="mb-6 font-mono tracking-[0.25em] text-(--text)">
                {eyebrow}
            </p>

            <h1>
                <span className="text-(--accent)">{headlineAccented}&nbsp;</span>{headline}
            </h1>
        </div>
    )
}