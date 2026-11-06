import React from 'react';
import { Checkbox as AntCheckbox } from 'antd';
import { Field, FieldProps } from 'formik';

interface Props {
    name: string;
    value: string;
    className?: string;
}

type InputProps = Omit<React.ComponentProps<typeof AntCheckbox>, 'name' | 'value' | 'checked' | 'onChange'>;

const Checkbox = ({ name, value, className, ...props }: Props & InputProps) => (
    <Field name={name}>
        {({ field, form }: FieldProps) => {
            if (!Array.isArray(field.value)) {
                console.error('Attempting to mount a checkbox using a field value that is not an array.');
                return null;
            }

            return (
                <AntCheckbox
                    {...props}
                    className={`${className || ''} luminol-checkbox`.trim()}
                    checked={field.value.includes(value)}
                    onClick={() => form.setFieldTouched(field.name, true)}
                    onChange={() => {
                        const values = new Set(field.value);
                        values.has(value) ? values.delete(value) : values.add(value);
                        form.setFieldValue(field.name, Array.from(values));
                    }}
                    data-luminol-ripple='true'
                />
            );
        }}
    </Field>
);

export default Checkbox;
