type ButtonComponentProps = {
    label: string;
    onClick: () => void;
}

export default function ButtonComponent({ label, onClick }: ButtonComponentProps) {
    return (
        <button
            onClick={onClick}
            className="cursor-pointer rounded-md bg-(--accent) px-6 py-2.5 text-base font-bold
                            text-white transition hover:bg-(--accent-hover) hover:shadow-(--shadow-red)">
            {label}
        </button>
    )
}