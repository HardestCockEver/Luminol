import React, { forwardRef, useMemo } from 'react';
import { Select as AntSelect } from 'antd';
import type { SelectProps as AntSelectProps } from 'antd';

interface Props extends Omit<AntSelectProps, 'onChange' | 'options' | 'value' | 'defaultValue'> {
    hideDropdownArrow?: boolean;
    name?: string;
    value?: string | number;
    defaultValue?: string | number;
    onChange?: (event: React.ChangeEvent<HTMLSelectElement>) => void;
}

const Select = forwardRef<any, Props>(({ children, onChange, value, defaultValue, name, ...props }, ref) => {
    const options = useMemo(
        () =>
            React.Children.toArray(children)
                .filter(React.isValidElement)
                .map((child) => {
                    const option = child as React.ReactElement<{
                        value?: string | number;
                        children?: React.ReactNode;
                        disabled?: boolean;
                    }>;

                    return {
                        value: option.props.value,
                        label: option.props.children,
                        disabled: option.props.disabled,
                    };
                }),
        [children]
    );

    const handleChange = (nextValue: string | number) => {
        if (!onChange) return;

        onChange({
            target: { value: String(nextValue) },
            currentTarget: { value: String(nextValue) },
        } as React.ChangeEvent<HTMLSelectElement>);
    };

    return (
        <AntSelect
            transitionName={''}
            {...props}
            ref={ref}
            id={name}
            value={value}
            defaultValue={defaultValue}
            options={options}
            onChange={handleChange}
            className={`${props.className || ''} luminol-select`.trim()}
            data-luminol-ripple='true'
        />
    );
});

Select.displayName = 'LuminolSelect';

export default Select;
