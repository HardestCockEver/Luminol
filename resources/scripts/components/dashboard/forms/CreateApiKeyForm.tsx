import React, { useState } from 'react';
import { Field, Form, Formik, FormikHelpers } from 'formik';
import { object, string } from 'yup';
import FormikFieldWrapper from '@/components/elements/FormikFieldWrapper';
import createApiKey from '@/api/account/createApiKey';
import { Actions, useStoreActions } from 'easy-peasy';
import { ApplicationStore } from '@/state';
import { httpErrorToHuman } from '@/api/http';
import SpinnerOverlay from '@/components/elements/SpinnerOverlay';
import { ApiKey } from '@/api/account/getApiKeys';
import Input, { Textarea } from '@/components/elements/Input';
import styled from 'styled-components/macro';
import ApiKeyModal from '@/components/dashboard/ApiKeyModal';

interface Values {
    description: string;
    allowedIps: string;
}

const CompactForm = styled(Form)`
    position: relative;
    display: grid;
    gap: 12px;
    margin: 0;
    font-family: var(--luminol-account-font, inherit);

    label {
        margin-bottom: 6px;
        font-family: inherit;
        font-size: 13px;
        font-weight: 500;
        line-height: 20px;
        text-transform: none;
    }

    input,
    textarea {
        font-family: inherit;
        font-size: 13px;
    }

    p {
        padding-top: 6px;
        font-size: 13px;
        line-height: 20px;
    }

    .luminol-input,
    .ant-input {
        box-shadow: none !important;
    }

    .luminol-input:focus-within {
        outline: 2px solid #a3a3a3;
        outline-offset: 2px;
    }

    button[type='submit'] {
        justify-self: start;
        min-height: 34px;
        padding: 7px 12px;
        border: 1px solid var(--luminol-border, #454545);
        border-radius: 6px;
        background: var(--luminol-hover, #303030);
        color: var(--luminol-text, #f5f5f5);
        font-family: inherit;
        font-size: var(--luminol-ui-font-size, 13px);
        font-weight: 500;
        line-height: 18px;
        cursor: pointer;
        transition: background-color 140ms ease, border-color 140ms ease;

        &:not(:disabled):hover {
            border-color: var(--luminol-text-muted, #5c5c5c);
            background: var(--luminol-border-subtle, #3b3b3b);
        }

        &:focus-visible {
            outline: 2px solid var(--luminol-primary);
            outline-offset: 2px;
        }

        &:disabled {
            opacity: 0.45;
            cursor: not-allowed;
        }
    }
`;

const CustomTextarea = styled(Textarea)`
    min-height: 88px;
    resize: vertical;
`;

export default ({ onKeyCreated }: { onKeyCreated: (key: ApiKey) => void }) => {
    const [apiKey, setApiKey] = useState('');
    const { addError, clearFlashes } = useStoreActions((actions: Actions<ApplicationStore>) => actions.flashes);

    const submit = (values: Values, { setSubmitting, resetForm }: FormikHelpers<Values>) => {
        clearFlashes('account');
        createApiKey(values.description, values.allowedIps)
            .then(({ secretToken, ...key }) => {
                resetForm();
                setSubmitting(false);
                setApiKey(`${key.identifier}${secretToken}`);
                onKeyCreated(key);
            })
            .catch((error) => {
                console.error(error);

                addError({ key: 'account', message: httpErrorToHuman(error) });
                setSubmitting(false);
            });
    };

    return (
        <>
            <ApiKeyModal visible={apiKey.length > 0} onModalDismissed={() => setApiKey('')} apiKey={apiKey} />
            <Formik
                onSubmit={submit}
                initialValues={{ description: '', allowedIps: '' }}
                validationSchema={object().shape({
                    allowedIps: string(),
                    description: string().required().min(4),
                })}
            >
                {({ isSubmitting }) => (
                    <CompactForm>
                        <SpinnerOverlay visible={isSubmitting} />
                        <FormikFieldWrapper
                            id={'api_key_description'}
                            label={'Description'}
                            name={'description'}
                            description={'Use at least 4 characters to identify this key.'}
                        >
                            <Field id={'api_key_description'} name={'description'} as={Input} autoComplete={'off'} />
                        </FormikFieldWrapper>
                        <FormikFieldWrapper
                            id={'api_key_allowed_ips'}
                            label={'Allowed IP addresses'}
                            name={'allowedIps'}
                            description={'One IP address per line. Leave blank to allow any IP address.'}
                        >
                            <Field
                                id={'api_key_allowed_ips'}
                                name={'allowedIps'}
                                as={CustomTextarea}
                                rows={3}
                                autoComplete={'off'}
                                spellCheck={false}
                            />
                        </FormikFieldWrapper>
                        <button type={'submit'} disabled={isSubmitting}>
                            Create API key
                        </button>
                    </CompactForm>
                )}
            </Formik>
        </>
    );
};
