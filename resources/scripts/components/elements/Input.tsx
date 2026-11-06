import React, { forwardRef } from 'react';
import { Input as AntInput } from 'antd';
import type { InputProps as AntInputProps } from 'antd';
import type { TextAreaProps } from 'antd/es/input';

export interface Props extends Omit<AntInputProps, 'size'> {
    isLight?: boolean;
    hasError?: boolean;
    size?: number | AntInputProps['size'];
}

const inputClassName = (className: string | undefined, isLight?: boolean) =>
    [className, 'luminol-input', isLight ? 'luminol-input--light' : undefined].filter(Boolean).join(' ');

const Input = forwardRef<any, Props>(({ className, isLight, hasError, status, size: _size, type, ...props }, ref) => {
    const inputProps = {
        ref,
        ...props,
        status: hasError ? 'error' : status,
        className: inputClassName(className, isLight),
    };

    return type === 'password' ? <AntInput.Password {...inputProps} /> : <AntInput {...inputProps} type={type} />;
});
Input.displayName = 'LuminolInput';

const Textarea = forwardRef<any, TextAreaProps & Pick<Props, 'isLight' | 'hasError'>>(
    ({ className, isLight, hasError, status, ...props }, ref) => (
        <AntInput.TextArea
            ref={ref}
            {...props}
            status={hasError ? 'error' : status}
            className={inputClassName(className, isLight)}
        />
    )
);
Textarea.displayName = 'LuminolTextarea';

export { Textarea };
export default Input;
