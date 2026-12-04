import React from 'react';
import { Field, FieldProps } from 'formik';
import { FileActionCheckbox } from '@/components/server/files/SelectFileCheckbox';

interface Props {
    id?: string;
    name: string;
    value: string;
    disabled?: boolean;
    className?: string;
}

const Checkbox = ({ id, name, value, disabled, className }: Props) => (
    <Field name={name}>
        {({ field, form }: FieldProps) => {
            if (!Array.isArray(field.value)) {
                console.error('Attempting to mount a checkbox using a field value that is not an array.');
                return null;
            }

            return (
                <FileActionCheckbox
                    id={id}
                    name={name}
                    value={value}
                    disabled={disabled}
                    className={className}
                    checked={field.value.includes(value)}
                    onClick={() => form.setFieldTouched(field.name, true)}
                    onChange={() => {
                        const values = new Set(field.value);
                        values.has(value) ? values.delete(value) : values.add(value);
                        form.setFieldValue(field.name, Array.from(values));
                    }}
                />
            );
        }}
    </Field>
);

export default Checkbox;
