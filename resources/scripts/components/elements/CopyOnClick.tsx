import React, { useEffect, useState } from 'react';
import copy from 'copy-to-clipboard';
import classNames from 'classnames';
import { CopyToast } from '@/components/elements/SensitiveIp';

interface CopyOnClickProps {
    text: string | number | null | undefined;
    showInNotification?: boolean;
    children: React.ReactNode;
}

const CopyOnClick = ({ text, showInNotification = true, children }: CopyOnClickProps) => {
    const [copied, setCopied] = useState(false);
    const [copySeq, setCopySeq] = useState(0);

    useEffect(() => {
        if (!copied) return undefined;

        const timeout = window.setTimeout(() => {
            setCopied(false);
        }, 2000);

        return () => {
            window.clearTimeout(timeout);
        };
    }, [copied, copySeq]);

    if (!React.isValidElement(children)) {
        throw new Error('Component passed to <CopyOnClick/> must be a valid React element.');
    }

    const child = !text
        ? React.Children.only(children)
        : React.cloneElement(React.Children.only(children), {
              // @ts-expect-error todo: check on this
              className: classNames(children.props.className || '', 'cursor-pointer'),
              onClick: (e: React.MouseEvent<HTMLElement>) => {
                  copy(String(text));
                  setCopied(true);
                  setCopySeq((n) => n + 1);
                  if (typeof children.props.onClick === 'function') {
                      children.props.onClick(e);
                  }
              },
          });

    const message = showInNotification ? `Copied "${String(text)}" to clipboard.` : 'Copied text to clipboard.';

    return (
        <>
            <CopyToast visible={copied} seq={copySeq} message={message} />
            {child}
        </>
    );
};

export default CopyOnClick;
