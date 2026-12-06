import React from 'react';

type Props = Readonly<{
    byKey?: string;
    className?: string;
}>;

/**
 * Flash messages are now rendered globally via <LuminolNotificationCenter />
 * in the centered compact horizontal card stack.
 */
const FlashMessageRender: React.FC<Props> = () => null;

export default FlashMessageRender;
