import React from 'react';
import { Actions, State, useStoreActions, useStoreState } from 'easy-peasy';
import { Form, Formik, FormikHelpers } from 'formik';
import Field from '@/components/elements/Field';
import * as Yup from 'yup';
import SpinnerOverlay from '@/components/elements/SpinnerOverlay';
import updateAccountPassword from '@/api/account/updateAccountPassword';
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
    current: string;
    password: string;
    confirmPassword: string;
}

const schema = Yup.object().shape({
    current: Yup.string().min(1).required('You must provide your current password.'),
    password: Yup.string().min(8).required(),
    confirmPassword: Yup.string().test(
        'password',
        'Password confirmation does not match the password you entered.',
        function (value) {
            return value === this.parent.password;
        }
    ),
});

export default () => {
    const user = useStoreState((state: State<ApplicationStore>) => state.user.data);
    const { clearFlashes, addFlash } = useStoreActions((actions: Actions<ApplicationStore>) => actions.flashes);

    if (!user) {
        return null;
    }

    const submit = (values: Values, { setSubmitting }: FormikHelpers<Values>) => {
        clearFlashes('account:password');
        updateAccountPassword({ ...values })
            .then(() => {
                // @ts-expect-error this is valid
                window.location = '/auth/login';
            })
            .catch((error) =>
                addFlash({
                    key: 'account:password',
                    type: 'error',
                    title: 'Error',
                    message: httpErrorToHuman(error),
                })
            )
            .then(() => setSubmitting(false));
    };

    return (
        <React.Fragment>
            <Formik
                onSubmit={submit}
                validationSchema={schema}
                initialValues={{ current: '', password: '', confirmPassword: '' }}
            >
                {({ isSubmitting, isValid }) => (
                    <React.Fragment>
                        <SpinnerOverlay size={'large'} visible={isSubmitting} />
                        <CompactForm>
                            <Field
                                id={'current_password'}
                                type={'password'}
                                name={'current'}
                                label={'Current password'}
                                autoComplete={'current-password'}
                            />
                            <div css={tw`mt-3`}>
                                <Field
                                    id={'new_password'}
                                    type={'password'}
                                    name={'password'}
                                    label={'New password'}
                                    autoComplete={'new-password'}
                                    description={'Use at least 8 characters and a password you do not use elsewhere.'}
                                />
                            </div>
                            <div css={tw`mt-3`}>
                                <Field
                                    id={'confirm_new_password'}
                                    type={'password'}
                                    name={'confirmPassword'}
                                    label={'Confirm new password'}
                                    autoComplete={'new-password'}
                                />
                            </div>
                            <p css={tw`mt-3 text-neutral-400`} style={{ fontSize: 13, lineHeight: 1.5 }}>
                                Changing your password signs you out. Sign in again with your new password.
                            </p>
                            <div css={tw`mt-3`}>
                                <button type={'submit'} disabled={isSubmitting || !isValid}>
                                    Update password
                                </button>
                            </div>
                        </CompactForm>
                    </React.Fragment>
                )}
            </Formik>
        </React.Fragment>
    );
};
