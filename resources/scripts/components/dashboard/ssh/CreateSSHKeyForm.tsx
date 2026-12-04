import React from 'react';
import { Field, Form, Formik, FormikHelpers } from 'formik';
import { object, string } from 'yup';
import FormikFieldWrapper from '@/components/elements/FormikFieldWrapper';
import Input, { Textarea } from '@/components/elements/Input';
import styled from 'styled-components/macro';
import { useFlashKey } from '@/plugins/useFlash';
import { createSSHKey, useSSHKeys } from '@/api/account/ssh-keys';

interface Values {
    name: string;
    publicKey: string;
}

const KeyForm = styled(Form)`
    display: grid;
    gap: 14px;
    margin: 0;

    label {
        margin-bottom: 6px;
        color: var(--luminol-text-secondary, #d4d4d4);
        font-family: inherit;
        font-size: 12px;
        font-weight: 500;
        line-height: 18px;
        letter-spacing: normal;
        text-transform: none;
    }

    input,
    textarea {
        padding: 8px 10px;
        color: var(--luminol-text, #ededed);
        font-family: inherit;
        font-size: var(--luminol-ui-font-size, 13px);
        line-height: 20px;
        background: var(--luminol-control, #141414);
        border: 1px solid var(--luminol-border, #383838);
        border-radius: 8px;
        box-shadow: none;
    }

    input:focus,
    textarea:focus {
        border-color: var(--luminol-primary);
        outline: 2px solid rgba(var(--luminol-primary-rgb), 0.22);
        outline-offset: 1px;
        box-shadow: none;
    }

    textarea {
        min-height: 112px;
        resize: vertical;
        font-family: var(--luminol-code-font, ui-monospace, SFMono-Regular, Menlo, monospace);
        font-size: 12px;
        overflow-wrap: anywhere;
    }

    p {
        margin-top: 6px;
        font-size: 13px;
        line-height: 20px;
    }
`;

const SaveButton = styled.button`
    justify-self: start;
    min-height: 36px;
    padding: 7px 12px;
    color: var(--luminol-text, #ededed);
    font-family: inherit;
    font-size: var(--luminol-ui-font-size, 13px);
    font-weight: 500;
    line-height: 20px;
    background: var(--luminol-hover, #292929);
    border: 1px solid var(--luminol-border, #484848);
    border-radius: 8px;
    cursor: pointer;
    transition: background-color 140ms ease, border-color 140ms ease;

    &:hover:not(:disabled) {
        background: var(--luminol-border-subtle, #333333);
    }

    &:focus-visible {
        outline: 2px solid var(--luminol-primary);
        outline-offset: 2px;
    }

    &:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }
`;

export default () => {
    const { clearAndAddHttpError } = useFlashKey('account');
    const { mutate } = useSSHKeys();

    const submit = (values: Values, { setSubmitting, resetForm }: FormikHelpers<Values>) => {
        clearAndAddHttpError();

        createSSHKey(values.name, values.publicKey)
            .then((key) => {
                resetForm();
                mutate((data) => (data || []).concat(key));
            })
            .catch((error) => clearAndAddHttpError(error))
            .then(() => setSubmitting(false));
    };

    return (
        <Formik
            onSubmit={submit}
            initialValues={{ name: '', publicKey: '' }}
            validationSchema={object().shape({
                name: string().required(),
                publicKey: string().required(),
            })}
        >
            {({ isSubmitting, isValid, dirty }) => (
                <KeyForm aria-busy={isSubmitting}>
                    <FormikFieldWrapper id={'ssh-key-name'} label={'Key name'} name={'name'}>
                        <Field
                            id={'ssh-key-name'}
                            name={'name'}
                            as={Input}
                            placeholder={'e.g. Work laptop'}
                            disabled={isSubmitting}
                        />
                    </FormikFieldWrapper>
                    <FormikFieldWrapper
                        id={'ssh-public-key'}
                        label={'Public key'}
                        name={'publicKey'}
                        description={'Paste your public SSH key, never your private key.'}
                    >
                        <Field
                            id={'ssh-public-key'}
                            name={'publicKey'}
                            as={Textarea}
                            rows={4}
                            spellCheck={false}
                            autoCapitalize={'none'}
                            autoCorrect={'off'}
                            placeholder={'ssh-ed25519 AAAA…'}
                            disabled={isSubmitting}
                        />
                    </FormikFieldWrapper>
                    <SaveButton type={'submit'} disabled={isSubmitting || !isValid || !dirty}>
                        {isSubmitting ? 'Saving key…' : 'Save key'}
                    </SaveButton>
                </KeyForm>
            )}
        </Formik>
    );
};
