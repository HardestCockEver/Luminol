import React, { forwardRef } from 'react';
import { Button as AntButton } from 'antd';
import type { ButtonProps as AntButtonProps } from 'antd';
import { Options, ButtonProps } from './types';

const LuminolButton = forwardRef<HTMLButtonElement, ButtonProps>(
    ({ children, shape, size, variant, type, ...rest }, ref) => {
        const className = `${rest.className || ''} ${
            shape === Options.Shape.IconSquare ? 'luminol-icon-button' : ''
        }`.trim();

        return (
            <AntButton
                {...(rest as unknown as AntButtonProps)}
                ref={ref as unknown as React.Ref<HTMLButtonElement>}
                type={variant === Options.Variant.Secondary ? 'default' : 'primary'}
                htmlType={type || 'button'}
                size={size === Options.Size.Small ? 'small' : size === Options.Size.Large ? 'large' : 'middle'}
                shape={shape === Options.Shape.IconSquare ? 'default' : undefined}
                className={className}
                data-luminol-ripple='true'
            >
                {children}
            </AntButton>
        );
    }
);

const TextButton = forwardRef<HTMLButtonElement, ButtonProps>(({ className, ref: _buttonRef, ...props }, ref) => (
    <LuminolButton
        {...props}
        ref={ref as React.Ref<HTMLButtonElement>}
        className={`${className || ''} luminol-text-button`.trim()}
        variant={Options.Variant.Secondary}
    />
));

const DangerButton = forwardRef<HTMLButtonElement, ButtonProps>(({ className, ref: _buttonRef, ...props }, ref) => (
    <LuminolButton {...props} ref={ref as React.Ref<HTMLButtonElement>} className={className} danger />
));

const Button = Object.assign(LuminolButton, {
    Sizes: Options.Size,
    Shapes: Options.Shape,
    Variants: Options.Variant,
    Text: TextButton,
    Danger: DangerButton,
});

export default Button;
