import React, { forwardRef } from 'react';
import { Button as AntButton } from 'antd';
import type { ButtonProps as AntButtonProps } from 'antd';

interface LuminolButtonProps extends Omit<AntButtonProps, 'type' | 'size' | 'danger' | 'loading' | 'color'> {
    isLoading?: boolean;
    size?: 'xsmall' | 'small' | 'large' | 'xlarge';
    color?: 'green' | 'red' | 'primary' | 'grey';
    isSecondary?: boolean;
    type?: AntButtonProps['type'] | React.ButtonHTMLAttributes<HTMLButtonElement>['type'];
}

const toAntSize = (size?: LuminolButtonProps['size']): AntButtonProps['size'] => {
    if (size === 'xsmall') return 'small';
    if (size === 'large' || size === 'xlarge') return 'large';
    return 'middle';
};

const isHtmlType = (type?: LuminolButtonProps['type']): type is React.ButtonHTMLAttributes<HTMLButtonElement>['type'] =>
    type === 'button' || type === 'submit' || type === 'reset';

const Button = forwardRef<HTMLButtonElement, LuminolButtonProps>(
    ({ children, isLoading, size, color, isSecondary, type, className, ...props }, ref) => {
        const danger = color === 'red';
        const buttonType = isHtmlType(type) ? (isSecondary ? 'default' : undefined) : type;
        const htmlType = isHtmlType(type) ? type : undefined;

        return (
            <AntButton
                {...props}
                ref={ref}
                className={className}
                type={buttonType || (isSecondary ? 'default' : 'primary')}
                htmlType={htmlType}
                size={toAntSize(size)}
                danger={danger}
                loading={isLoading}
                block={size === 'xlarge' || props.block}
                data-luminol-ripple='true'
            >
                {children}
            </AntButton>
        );
    }
);
Button.displayName = 'LuminolButton';

type LinkProps = Omit<LuminolButtonProps, 'type'> & { href: string };

const LinkButton = forwardRef<HTMLAnchorElement, LinkProps>(({ children, href, size, ...props }, ref) => (
    <AntButton
        ref={ref as unknown as React.Ref<HTMLButtonElement>}
        href={href}
        type={'link'}
        size={toAntSize(size)}
        {...(props as AntButtonProps)}
        data-luminol-ripple='true'
    >
        {children}
    </AntButton>
));
LinkButton.displayName = 'LuminolLinkButton';

export const ButtonStyle = Button;
export { LinkButton };
export default Button;
