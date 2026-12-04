import React from 'react';
import { Actions, State, useStoreActions, useStoreState } from 'easy-peasy';
import { Form, Formik, FormikHelpers } from 'formik';
import * as Yup from 'yup';
import SpinnerOverlay from '@/components/elements/SpinnerOverlay';
import Field from '@/components/elements/Field';
import { httpErrorToHuman } from '@/api/http';
import { ApplicationStore } from '@/state';
import tw from 'twin.macro';
import styled from 'styled-components/macro';

const CompactForm = styled(Form)`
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
    .input-help {
        font-family: inherit;
        font-size: 13px;
    }

    .input-help {
        margin-top: 6px;
        line-height: 1.5;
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

interface Values {
    email: string;
    password: string;
}

const schema = Yup.object().shape({
    email: Yup.string().email().required(),
    password: Yup.string().required('You must provide your current account password.'),
});

export default () => {
    const user = useStoreState((state: State<ApplicationStore>) => state.user.data);
    const updateEmail = useStoreActions((state: Actions<ApplicationStore>) => state.user.updateUserEmail);

    const { clearFlashes, addFlash } = useStoreActions((actions: Actions<ApplicationStore>) => actions.flashes);

    const submit = (values: Values, { resetForm, setSubmitting }: FormikHelpers<Values>) => {
        clearFlashes('account:email');

        updateEmail({ ...values })
            .then(() =>
                addFlash({
                    type: 'success',
                    key: 'account:email',
                    message: 'Your primary email has been updated.',
                })
            )
            .catch((error) =>
                addFlash({
                    type: 'error',
                    key: 'account:email',
                    title: 'Error',
                    message: httpErrorToHuman(error),
                })
            )
            .then(() => {
                resetForm();
                setSubmitting(false);
            });
    };

    return (
        <Formik onSubmit={submit} validationSchema={schema} initialValues={{ email: user!.email, password: '' }}>
            {({ isSubmitting, isValid }) => (
                <React.Fragment>
                    <SpinnerOverlay size={'large'} visible={isSubmitting} />
                    <CompactForm>
                        <Field
                            id={'current_email'}
                            type={'email'}
                            name={'email'}
                            label={'Email address'}
                            autoComplete={'email'}
                        />
                        <div css={tw`mt-3`}>
                            <Field
                                id={'confirm_password'}
                                type={'password'}
                                name={'password'}
                                label={'Current password'}
                                autoComplete={'current-password'}
                                description={'Enter your password to confirm this change.'}
                            />
                        </div>
                        <div css={tw`mt-3`}>
                            <button type={'submit'} disabled={isSubmitting || !isValid}>
                                Update email
                            </button>
                        </div>
                    </CompactForm>
                </React.Fragment>
            )}
        </Formik>
    );
};
