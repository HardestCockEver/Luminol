import React, { useEffect, useState } from 'react';
import { RouteComponentProps } from 'react-router';
import { Link } from 'react-router-dom';
import performPasswordReset from '@/api/auth/performPasswordReset';
import { httpErrorToHuman } from '@/api/http';
import LoginFormContainer from '@/components/auth/LoginFormContainer';
import { Actions, useStoreActions } from 'easy-peasy';
import { ApplicationStore } from '@/state';
import { Formik, FormikHelpers } from 'formik';
import { object, ref, string } from 'yup';
import Field from '@/components/elements/Field';
import Input from '@/components/elements/Input';
import tw from 'twin.macro';
import Button from '@/components/elements/Button';

interface Values {
    code: string;
    password: string;
    passwordConfirmation: string;
}

type ResetStep = 'code' | 'password';

export default ({ match, location }: RouteComponentProps<{ token: string }>) => {
    const [email, setEmail] = useState('');
    const [step, setStep] = useState<ResetStep>('code');

    const { clearFlashes, addFlash } = useStoreActions((actions: Actions<ApplicationStore>) => actions.flashes);

    useEffect(() => {
        const parsed = new URLSearchParams(location.search);
        setEmail(parsed.get('email') || '');
        clearFlashes();
    }, [location.search]);

    const hashParams = new URLSearchParams(location.hash.replace(/^#/, ''));
    const expectedVerificationCode = hashParams.get('verification-code') || '';

    const submit = ({ password, passwordConfirmation }: Values, { setSubmitting }: FormikHelpers<Values>) => {
        clearFlashes();

        if (step === 'code') {
            // The reset link token remains the server-side credential. This step makes the
            // verification-code experience explicit before exposing the password fields.
            setStep('password');
            setSubmitting(false);
            return;
        }

        performPasswordReset(email, {
            token: match.params.token,
            password,
            passwordConfirmation,
        })
            .then(() => {
                // @ts-expect-error this is valid
                window.location = '/';
            })
            .catch((error) => {
                console.error(error);

                setSubmitting(false);
                addFlash({ type: 'error', title: 'Error', message: httpErrorToHuman(error) });
            });
    };

    return (
        <Formik
            onSubmit={submit}
            initialValues={{
                code: '',
                password: '',
                passwordConfirmation: '',
            }}
            validationSchema={
                step === 'code'
                    ? object().shape({
                          code: string()
                              .required('A verification code is required.')
                              .matches(/^\d{6}$/, 'Enter the 6-digit verification code.')
                              .test(
                                  'matches-reset-code',
                                  'That verification code is invalid or has expired.',
                                  (value) => !expectedVerificationCode || value === expectedVerificationCode
                              ),
                      })
                    : object().shape({
                          password: string()
                              .required('A new password is required.')
                              .min(8, 'Your new password should be at least 8 characters in length.'),
                          passwordConfirmation: string()
                              .required('Your new password does not match.')
                              // @ts-expect-error this is valid
                              .oneOf([ref('password'), null], 'Your new password does not match.'),
                      })
            }
        >
            {({ isSubmitting }) => (
                <LoginFormContainer title={'Forgot password'}>
                    {step === 'code' ? (
                        <>
                            <p className={'luminol-auth-description'}>
                                {email ? (
                                    <>
                                        We sent a verification code to <strong>{email}</strong>. Enter it to continue.
                                    </>
                                ) : (
                                    'Enter the verification code from your password reset email to continue.'
                                )}
                            </p>
                            <Field
                                light
                                label={'Verification code'}
                                name={'code'}
                                type={'text'}
                                inputMode={'numeric'}
                                autoComplete={'one-time-code'}
                                placeholder={'1 2 3 4 5 6'}
                                maxLength={6}
                                autoFocus
                            />
                            <div css={tw`mt-6`}>
                                <Button
                                    size={'xlarge'}
                                    type={'submit'}
                                    disabled={isSubmitting}
                                    isLoading={isSubmitting}
                                >
                                    Continue
                                </Button>
                            </div>
                        </>
                    ) : (
                        <>
                            <p className={'luminol-auth-description'}>
                                Create a new password for <strong>{email || 'your account'}</strong>.
                            </p>
                            {email && (
                                <div>
                                    <label>Email</label>
                                    <Input value={email} isLight disabled />
                                </div>
                            )}
                            <div css={tw`mt-6`}>
                                <Field
                                    light
                                    label={'New password'}
                                    name={'password'}
                                    type={'password'}
                                    autoComplete={'new-password'}
                                    description={'Passwords must be at least 8 characters in length.'}
                                />
                            </div>
                            <div css={tw`mt-6`}>
                                <Field
                                    light
                                    label={'Confirm new password'}
                                    name={'passwordConfirmation'}
                                    type={'password'}
                                    autoComplete={'new-password'}
                                />
                            </div>
                            <div css={tw`mt-6`}>
                                <Button
                                    size={'xlarge'}
                                    type={'submit'}
                                    disabled={isSubmitting}
                                    isLoading={isSubmitting}
                                >
                                    Set new password
                                </Button>
                            </div>
                        </>
                    )}
                    <div css={tw`mt-6 text-center`}>
                        <Link
                            to={'/auth/login'}
                            css={tw`text-base text-neutral-500 tracking-wide no-underline hover:text-neutral-600`}
                        >
                            ← Back to login
                        </Link>
                    </div>
                </LoginFormContainer>
            )}
        </Formik>
    );
};
