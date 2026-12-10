import * as React from 'react';
import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import requestPasswordResetEmail from '@/api/auth/requestPasswordResetEmail';
import { httpErrorToHuman } from '@/api/http';
import LoginFormContainer from '@/components/auth/LoginFormContainer';
import { useStoreState } from 'easy-peasy';
import Field from '@/components/elements/Field';
import { Formik, FormikHelpers } from 'formik';
import { object, string } from 'yup';
import Button from '@/components/elements/Button';
import CaptchaWidget, { CaptchaWidgetHandle } from '@/components/auth/CaptchaWidget';
import useFlash from '@/plugins/useFlash';

interface Values {
    email: string;
}

export default () => {
    const ref = useRef<CaptchaWidgetHandle>(null);
    const token = useRef('');
    const pendingSubmitRef = useRef(false);
    const waitTimerRef = useRef<number | null>(null);

    const { clearFlashes, addFlash } = useFlash();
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

    const handleSubmission = ({ email }: Values, { setSubmitting, resetForm }: FormikHelpers<Values>) => {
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
                        addFlash({
                            type: 'error',
                            title: 'Error',
                            message: 'Please complete the CAPTCHA verification above to continue.',
                        });
                    }
                }, 1200);
                return;
            }

            ref.current!.execute().catch((error) => {
                console.error(error);
                pendingSubmitRef.current = false;
                setSubmitting(false);
                addFlash({ type: 'error', title: 'Error', message: httpErrorToHuman(error) });
            });

            return;
        }

        pendingSubmitRef.current = false;
        if (waitTimerRef.current !== null) {
            window.clearTimeout(waitTimerRef.current);
            waitTimerRef.current = null;
        }

        requestPasswordResetEmail(email, token.current)
            .then((response) => {
                resetForm();
                addFlash({ type: 'success', title: 'Success', message: response });
            })
            .catch((error) => {
                console.error(error);
                addFlash({ type: 'error', title: 'Error', message: httpErrorToHuman(error) });
            })
            .then(() => {
                token.current = '';
                if (ref.current) ref.current.reset();

                setSubmitting(false);
            });
    };

    return (
        <Formik
            onSubmit={handleSubmission}
            initialValues={{ email: '' }}
            validationSchema={object().shape({
                email: string()
                    .email('A valid email address must be provided to continue.')
                    .required('A valid email address must be provided to continue.'),
            })}
        >
            {({ isSubmitting, setSubmitting, submitForm }) => (
                <LoginFormContainer title={'Forgot password'}>
                    <p className={'luminol-auth-description'}>
                        Enter your login email and we&apos;ll send a <strong>6-digit verification code</strong> to set a
                        new password.
                    </p>
                    <div className={'luminol-auth-field'}>
                        <Field
                            light
                            id={'reset-email'}
                            label={'Email address'}
                            placeholder={'Email address'}
                            name={'email'}
                            type={'email'}
                            autoComplete={'email'}
                            autoCapitalize={'none'}
                            spellCheck={false}
                            disabled={isSubmitting}
                        />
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
                                if (message) addFlash({ type: 'error', title: 'Error', message });
                            }}
                        />
                    )}
                    <Button type={'submit'} size={'xlarge'} disabled={isSubmitting} isLoading={isSubmitting}>
                        Send verification code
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
                                if (message) addFlash({ type: 'error', title: 'Error', message });
                            }}
                        />
                    )}
                    <div className={'luminol-auth-back'}>
                        <Link to={'/auth/login'}>Back to login</Link>
                    </div>
                </LoginFormContainer>
            )}
        </Formik>
    );
};
