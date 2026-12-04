import React, { useEffect } from 'react';
import MessageBox from '@/components/MessageBox';
import { useStoreActions, useStoreState } from 'easy-peasy';
import tw from 'twin.macro';
import { useLuminolPreferences } from '@/components/luminol/LuminolPreferences';

type Props = Readonly<{
    byKey?: string;
    className?: string;
}>;

const FlashMessageRender = ({ byKey, className }: Props) => {
    const { preferences } = useLuminolPreferences();
    const clearFlashes = useStoreActions((actions) => actions.flashes.clearFlashes);
    const flashes = useStoreState((state) =>
        state.flashes.items.filter((flash) => (byKey ? flash.key === byKey : true))
    );

    useEffect(() => {
        if (preferences.keepErrorsUntilDismissed || !flashes.length) {
            return undefined;
        }

        const hasErrorOrWarning = flashes.some((f) => f.type === 'error' || f.type === 'warning');
        if (!hasErrorOrWarning) {
            return undefined;
        }

        const timer = window.setTimeout(() => {
            clearFlashes(byKey);
        }, 6000);

        return () => window.clearTimeout(timer);
    }, [flashes, byKey, clearFlashes, preferences.keepErrorsUntilDismissed]);

    return flashes.length ? (
        <div className={className}>
            {flashes.map((flash, index) => (
                <React.Fragment key={flash.id || flash.type + flash.message}>
                    {index > 0 && <div css={tw`mt-2`}></div>}
                    <MessageBox
                        type={flash.type}
                        title={flash.title}
                        closable={flash.type === 'error' || flash.type === 'warning'}
                        onClose={() => clearFlashes(flash.key ?? byKey)}
                    >
                        {flash.message}
                    </MessageBox>
                </React.Fragment>
            ))}
        </div>
    ) : null;
};

export default FlashMessageRender;
