import React, { forwardRef, useEffect, useImperativeHandle, useMemo, useState } from 'react';
import LuminolSelect, { SelectOption } from '@/components/elements/LuminolSelect';

interface Props {
    id?: string;
    name?: string;
    value?: string | number;
    defaultValue?: string | number;
    disabled?: boolean;
    searchable?: boolean;
    hideDropdownArrow?: boolean;
    placeholder?: string;
    className?: string;
    children?: React.ReactNode;
    onChange?: (event: React.ChangeEvent<HTMLSelectElement>) => void;
    onBlur?: (event: React.FocusEvent<HTMLSelectElement>) => void;
}

const extractText = (node: React.ReactNode): string => {
    if (node === null || node === undefined || typeof node === 'boolean') {
        return '';
    }
    if (typeof node === 'string' || typeof node === 'number') {
        return String(node);
    }
    if (Array.isArray(node)) {
        return node.map(extractText).join('');
    }
    if (React.isValidElement(node)) {
        return extractText((node.props as { children?: React.ReactNode }).children);
    }
    return '';
};

const collectOptions = (children: React.ReactNode): SelectOption[] => {
    const result: SelectOption[] = [];

    React.Children.forEach(children, (child) => {
        if (!React.isValidElement(child)) return;

        if (child.type === React.Fragment) {
            result.push(...collectOptions((child.props as { children?: React.ReactNode }).children));
            return;
        }

        const props = child.props as {
            value?: string | number;
            children?: React.ReactNode;
            disabled?: boolean;
        };
        const label = extractText(props.children);
        const optionValue = props.value !== undefined ? String(props.value) : label;

        if (!label && props.disabled && props.value === undefined) {
            return;
        }

        result.push({
            value: optionValue,
            label: label || optionValue,
            disabled: Boolean(props.disabled),
        });
    });

    return result;
};

const Select = forwardRef<any, Props>(
    (
        {
            id,
            name,
            value,
            defaultValue,
            disabled,
            searchable,
            hideDropdownArrow,
            placeholder,
            className,
            children,
            onChange,
        },
        ref
    ) => {
        const options = useMemo(() => collectOptions(children), [children]);
        const isControlled = value !== undefined;

        const firstEnabledValue = useMemo(
            () => options.find((opt) => !opt.disabled)?.value ?? options[0]?.value ?? '',
            [options]
        );

        const [internalValue, setInternalValue] = useState<string>(() =>
            defaultValue !== undefined ? String(defaultValue) : firstEnabledValue
        );

        useEffect(() => {
            if (isControlled) return;
            if (defaultValue !== undefined) {
                setInternalValue(String(defaultValue));
            } else if (!options.some((opt) => opt.value === internalValue) && firstEnabledValue) {
                setInternalValue(firstEnabledValue);
            }
        }, [defaultValue, firstEnabledValue, internalValue, isControlled, options]);

        const resolvedValue = isControlled ? String(value) : internalValue;

        useImperativeHandle(ref, () => ({
            value: resolvedValue,
            name: name || '',
        }));

        const handleChange = (nextValue: string) => {
            if (!isControlled) {
                setInternalValue(nextValue);
            }

            if (!onChange) return;

            const targetObj = {
                name: name || '',
                id: id || name || '',
                value: nextValue,
                type: 'select-one',
            };

            onChange({
                target: targetObj,
                currentTarget: targetObj,
                preventDefault: () => undefined,
                stopPropagation: () => undefined,
            } as unknown as React.ChangeEvent<HTMLSelectElement>);
        };

        return (
            <LuminolSelect
                id={id || name}
                name={name}
                value={resolvedValue}
                options={options}
                disabled={disabled}
                hideChevron={hideDropdownArrow}
                searchable={searchable ?? options.length >= 8}
                placeholder={placeholder}
                className={className}
                onChange={handleChange}
            />
        );
    }
);

Select.displayName = 'LuminolSelectField';

export default Select;
