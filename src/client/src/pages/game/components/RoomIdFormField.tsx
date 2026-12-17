import type {Dispatch, SetStateAction} from "react";

type RoomIdFormFieldProps = {
    setRoomID: Dispatch<SetStateAction<string>>;
    validateForm: () => boolean;
};

export default function RoomIdFormField({ setRoomID, validateForm }: RoomIdFormFieldProps) {
    return (
        <div>
            <label htmlFor="roomId" className="mb-2 block text-sm text-(--text)">
                Room&nbsp;ID
            </label>

            <input
                id="roomId"
                name="roomId"
                type="number"
                placeholder="1, 2, 3..."
                required
                className="w-full
                    border border-(--accent)/40 focus:border-(--accent)
                    focus:shadow-(--shadow-red-soft)
                    bg-(--bg-secondary)
                    px-4 py-3
                    placeholder:text-(--text-muted)
                    outline-none
                    transition
                    [&::-webkit-inner-spin-button]:appearance-none
                "
                data-testid="room-id-form-field"
                onChange={e => setRoomID(e.target.value)}
                onBlur={validateForm}
            />
        </div>
    )
}