import {useEffect, useState} from "react";
import {PLAYER_NAME_PATTERN_REGEXP, ROOM_ID_PATTERN_REGEXP} from "@shared/utils/regexPatterns.ts";
import FormButton from "@client/src/pages/game/components/FormButton.tsx";
import PlayerNameFormField from "@client/src/pages/game/components/PlayerNameFormField.tsx";
import FormErrorsDisplay from "@client/src/pages/game/components/FormErrorsDisplay.tsx";
import RoomIdFormField from "@client/src/pages/game/components/RoomIdFormField.tsx";
import Headline from "@client/src/components/Headline.tsx";
import {
    useStoreIsConnected,
    useStorePlayerName,
    useStoreRoomId,
    useStoreSocketActions
} from "@client/src/stores/store.ts";
import {getGameRoomRoute, ROUTES} from "@client/src/routes.ts";
import {useNavigate} from "react-router-dom";

export type FormError = {
    key: string;
    message: string;
}

export type FormErrors = Array<FormError>

export default function RegisterForm() {
    const [formPlayerName, setFormPlayerName] = useState<string>('');
    const [formRoomId, setFormRoomId] = useState<string>('');
    const [errors, setErrors] = useState<FormErrors>([]);

    const navigate = useNavigate();

    const { connect } = useStoreSocketActions();
    const storeRoomId = useStoreRoomId();
    const storePlayerName = useStorePlayerName();
    const isConnected = useStoreIsConnected();

    function validateForm(): boolean {
        let newErrors: typeof errors = [];

        if (!!formPlayerName.trim() && !PLAYER_NAME_PATTERN_REGEXP.test(formPlayerName)) {
            newErrors.push({
                key: formPlayerName,
                message: 'must only contain letters and numbers, up to 50 characters'
            });
        }

        if (!!formRoomId.trim() && !ROOM_ID_PATTERN_REGEXP.test(formRoomId)) {
            newErrors.push({
                key: formRoomId,
                message: 'must be between 1 and 9999'
            });
        }

        setErrors(newErrors);

        return newErrors.length === 0;
    }

    function submit(): void {
        if (!validateForm()) {
            return;
        }

        // onSubmit(roomId, playerName);
        connect(formRoomId, formPlayerName);
    }

    useEffect(() => {
        if (isConnected && storeRoomId && storePlayerName) {
            navigate(getGameRoomRoute(storeRoomId, storePlayerName), { replace: true });
        } else if (!isConnected) {
            navigate(ROUTES.FORM, { replace: true });
        }
    }, [isConnected, storeRoomId, storePlayerName, navigate])

    return (
        <div className="mx-auto flex w-full flex-1 max-w-xl items-center px-6">
            <form className="flex flex-col gap-2 w-full" action={submit}>
                <Headline headlineAccented='JOIN' headline='ROOM' eyebrow='READY. SET. PLAY.'/>

                <PlayerNameFormField setPlayerName={setFormPlayerName} validateForm={validateForm}/>
                <RoomIdFormField setRoomId={setFormRoomId} validateForm={validateForm}/>
                <FormErrorsDisplay errors={errors}/>
                <FormButton/>
            </form>
        </div>
    )
}