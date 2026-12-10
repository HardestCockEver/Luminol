import React, { useEffect, useRef, useState } from 'react';
import { Link, RouteComponentProps } from 'react-router-dom';
import login from '@/api/auth/login';
import passkeyLogin from '@/api/auth/passkeyLogin';
import LoginFormContainer from '@/components/auth/LoginFormContainer';
import { useStoreState } from 'easy-peasy';
import { Formik, FormikHelpers } from 'formik';
import { object, string } from 'yup';
import Field from '@/components/elements/Field';
import Button from '@/components/elements/Button';
import CaptchaWidget, { CaptchaWidgetHandle } from '@/components/auth/CaptchaWidget';
import useFlash from '@/plugins/useFlash';
import { Fingerprint } from 'lucide';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import { isPasskeySupported, isWebAuthnCancelled, webauthnErrorToHuman } from '@/lib/webauthn';

interface Values {
    username: string;
    password: string;
}

const LoginContainer = ({ history }: RouteComponentProps) => {
    const ref = useRef<CaptchaWidgetHandle>(null);
    const token = useRef('');
    const pendingSubmitRef = useRef(false);
    const waitTimerRef = useRef<number | null>(null);
    const [showGoogleNotice, setShowGoogleNotice] = useState(false);
    const [isPasskeySubmitting, setIsPasskeySubmitting] = useState(false);
    const passkeySupported = isPasskeySupported();

    const { clearFlashes, clearAndAddHttpError, addError } = useFlash();
    const {
        enabled: recaptchaEnabled,
        provider = 'recaptcha',
        siteKey,
    } = useStoreState((state) => state.settings.data!.recaptcha);

    useEffect(() => {
        clearFlashes();
        return () => {
            if (waitTimerRef.current !== null) {
                window.clearTimeout(waitTimerRef.current);
            }
        };
    }, []);

    const onPasskeyLogin = () => {
        if (isPasskeySubmitting) return;

        clearFlashes();
        if (!passkeySupported) {
            addError({ message: 'Passkeys are not supported in this browser or require an HTTPS connection.' });
            return;
        }

        setIsPasskeySubmitting(true);
        passkeyLogin()
            .then((response) => {
                if (response.complete) {
                    // @ts-expect-error this is valid
                    window.location = response.intended || '/';
                    return;
                }

                history.replace('/auth/login/checkpoint', { token: response.confirmationToken });
            })
            .catch((error) => {
                setIsPasskeySubmitting(false);
                if (isWebAuthnCancelled(error)) {
                    return;
                }
                if (error instanceof Error && 'isAxiosError' in error) {
                    clearAndAddHttpError({ error });
                } else {
                    addError({ message: webauthnErrorToHuman(error) });
                }
            });
    };

    const onSubmit = (values: Values, { setSubmitting }: FormikHelpers<Values>) => {
        clearFlashes();

        // If there is no token in the state yet, request the token and then abort this submit request
        // since it will be re-submitted when the captcha data is returned by the component.
        if (recaptchaEnabled && !token.current) {
            pendingSubmitRef.current = true;

            if (provider === 'turnstile') {
                if (waitTimerRef.current !== null) {
                    window.clearTimeout(waitTimerRef.current);
                }
                waitTimerRef.current = window.setTimeout(() => {
                    waitTimerRef.current = null;
                    if (!token.current) {
                        setSubmitting(false);
                        addError({ message: 'Please complete the CAPTCHA verification above to continue.' });
                    }
                }, 1200);
                return;
            }

            ref.current!.execute().catch((error) => {
                console.error(error);
                pendingSubmitRef.current = false;
                setSubmitting(false);
                addError({ message: error instanceof Error ? error.message : 'Unable to initialize CAPTCHA check.' });
            });

            return;
        }

        pendingSubmitRef.current = false;
        if (waitTimerRef.current !== null) {
            window.clearTimeout(waitTimerRef.current);
            waitTimerRef.current = null;
        }

        login({ ...values, recaptchaData: token.current })
            .then((response) => {
                if (response.complete) {
                    // @ts-expect-error this is valid
                    window.location = response.intended || '/';
                    return;
                }

                history.replace('/auth/login/checkpoint', { token: response.confirmationToken });
            })
            .catch((error) => {
                console.error(error);

                token.current = '';
                if (ref.current) ref.current.reset();

                setSubmitting(false);
                clearAndAddHttpError({ error });
            });
    };

    return (
        <Formik
            onSubmit={onSubmit}
            initialValues={{ username: '', password: '' }}
            validationSchema={object().shape({
                username: string().required('A username or email must be provided.'),
                password: string().required('Please enter your account password.'),
            })}
        >
            {({ isSubmitting, setSubmitting, submitForm }) => (
                <LoginFormContainer title={'Log in'}>
                    <button
                        type={'button'}
                        className={'luminol-auth-social'}
                        onClick={onPasskeyLogin}
                        disabled={isSubmitting || isPasskeySubmitting}
                    >
                        <LuminolIcon icon={Fingerprint} size={15} reducedMotion={'always'} />
                        {isPasskeySubmitting ? 'Waiting for passkey…' : 'Continue with passkey'}
                    </button>
                    <button
                        type={'button'}
                        className={'luminol-auth-social'}
                        onClick={() => setShowGoogleNotice(true)}
                        disabled={isSubmitting || isPasskeySubmitting}
                        aria-describedby={showGoogleNotice ? 'google-sign-in-notice' : undefined}
                    >
                        <svg viewBox={'0 0 24 24'} aria-hidden={'true'} focusable={'false'}>
                            <path
                                fill={'currentColor'}
                                d={
                                    'M21.8 12.2c0-.7-.1-1.4-.2-2.2H12v4h5.5a4.7 4.7 0 0 1-2 3.1v2.6h3.3c1.9-1.8 3-4.4 3-7.5ZM12 22c2.7 0 5-.9 6.8-2.3l-3.3-2.6c-.9.6-2.1 1-3.5 1a6 6 0 0 1-5.6-4.2H3v2.7A10 10 0 0 0 12 22ZM6.4 13.9a6 6 0 0 1 0-3.8V7.4H3a10 10 0 0 0 0 9.2l3.4-2.7ZM12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.8A9.6 9.6 0 0 0 12 2a10 10 0 0 0-9 5.4l3.4 2.7A6 6 0 0 1 12 5.9Z'
                                }
                            />
                        </svg>
                        Continue with Google
                    </button>
                    {showGoogleNotice && (
                        <p id={'google-sign-in-notice'} className={'luminol-auth-notice'} role={'status'}>
                            Google sign-in isn&apos;t available yet. Please use your email or username and password
                            below.
                        </p>
                    )}
                    <div className={'luminol-auth-divider'} aria-hidden={'true'}>
                        OR
                    </div>
                    <div className={'luminol-auth-field'}>
                        <Field
                            light
                            id={'login-username'}
                            type={'text'}
                            label={'Email address or username'}
                            placeholder={'Email address'}
                            name={'username'}
                            autoComplete={'username webauthn'}
                            autoCapitalize={'none'}
                            spellCheck={false}
                            disabled={isSubmitting || isPasskeySubmitting}
                        />
                    </div>
                    <div className={'luminol-auth-field'}>
                        <Field
                            light
                            id={'login-password'}
                            type={'password'}
                            label={'Password'}
                            placeholder={'Password'}
                            name={'password'}
                            autoComplete={'current-password'}
                            disabled={isSubmitting || isPasskeySubmitting}
                        />
                    </div>
                    <div className={'luminol-auth-forgot'}>
                        <Link to={'/auth/password'}>Forgot password?</Link>
                    </div>
                    {recaptchaEnabled && provider === 'turnstile' && (
                        <CaptchaWidget
                            ref={ref}
                            provider={provider}
                            siteKey={siteKey || '_invalid_key'}
                            onVerify={(response) => {
                                token.current = response;
                                if (waitTimerRef.current !== null) {
                                    window.clearTimeout(waitTimerRef.current);
                                    waitTimerRef.current = null;
                                }
                                if (pendingSubmitRef.current) {
                                    pendingSubmitRef.current = false;
                                    clearFlashes();
                                    void submitForm();
                                }
                            }}
                            onExpire={() => {
                                setSubmitting(false);
                                token.current = '';
                            }}
                            onError={(message) => {
                                pendingSubmitRef.current = false;
                                setSubmitting(false);
                                token.current = '';
                                if (message) addError({ message });
                            }}
                        />
                    )}
                    <Button
                        type={'submit'}
                        size={'xlarge'}
                        isLoading={isSubmitting}
                        disabled={isSubmitting || isPasskeySubmitting}
                    >
                        Log in
                    </Button>
                    {recaptchaEnabled && provider !== 'turnstile' && (
                        <CaptchaWidget
                            ref={ref}
                            provider={provider}
                            siteKey={siteKey || '_invalid_key'}
                            onVerify={(response) => {
                                token.current = response;
                                pendingSubmitRef.current = false;
                                void submitForm();
                            }}
                            onExpire={() => {
                                pendingSubmitRef.current = false;
                                setSubmitting(false);
                                token.current = '';
                            }}
                            onError={(message) => {
                                pendingSubmitRef.current = false;
                                setSubmitting(false);
                                token.current = '';
                                if (message) addError({ message });
                            }}
                        />
                    )}
                </LoginFormContainer>
            )}
        </Formik>
    );
};

export default LoginContainer;
