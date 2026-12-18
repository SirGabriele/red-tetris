import {useFormStatus} from "react-dom";

export default function FormButton() {
    const data = useFormStatus();
    const isLoading = data.pending;

    return (
        <button
            type="submit"
            disabled={isLoading}
            className="cursor-pointer
                rounded-md
                bg-(--accent) hover:bg-(--accent-hover) hover:shadow-(--shadow-red)
                px-6 py-2.5
                text-base font-bold text-white
                transition"
            data-testid="submit-button-form-field"
        >
            {isLoading && (<Spinner/>)}<span>{isLoading ? 'Loading...' : 'Play'}</span>
        </button>
    )
}

function Spinner() {
    return (
        <span
            aria-hidden="true"
            className="h-4
                    w-4
                    rounded-full
                    border-2
                    border-white/30
                    animate-spin
                    border-t-white"
        />
    )
}