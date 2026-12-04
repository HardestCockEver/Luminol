import React, { useEffect, useState } from 'react';
import Modal, { RequiredModalProps } from '@/components/elements/Modal';
import { Field as FormikField, Form, Formik, FormikHelpers, useFormikContext } from 'formik';
import { boolean, object, string } from 'yup';
import { Archive } from 'lucide';
import styled from 'styled-components/macro';
import Field from '@/components/elements/Field';
import FormikFieldWrapper from '@/components/elements/FormikFieldWrapper';
import useFlash from '@/plugins/useFlash';
import createServerBackup from '@/api/server/backups/createServerBackup';
import FlashMessageRender from '@/components/FlashMessageRender';
import { Button } from '@/components/elements/button/index';
import { Textarea } from '@/components/elements/Input';
import getServerBackups from '@/api/swr/getServerBackups';
import { ServerContext } from '@/state/server';
import FormikSwitch from '@/components/elements/FormikSwitch';
import Can from '@/components/elements/Can';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';
import { WithClassname } from '@/components/types';

interface Values {
    name: string;
    ignored: string;
    isLocked: boolean;
}

const ModalHeader = styled.div`
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding-bottom: 14px;
    margin: 0 28px 16px 0;
    border-bottom: 1px solid var(--luminol-border-subtle, #1f1f1f);
`;

const HeaderIcon = styled.div`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    flex: none;
    border-radius: 8px;
    background: rgba(var(--luminol-primary-rgb), 0.14);
    border: 0;
    color: var(--luminol-primary);
`;

const HeaderText = styled.div`
    min-width: 0;

    h2 {
        margin: 0;
        color: var(--luminol-text, #f0f0f0);
        font-size: 16px;
        font-weight: 600;
        line-height: 22px;
    }

    p {
        margin: 3px 0 0;
        color: var(--luminol-text-muted, #9ca3af);
        font-size: 13px;
        line-height: 18px;
    }
`;

const FieldStack = styled.div`
    display: flex;
    flex-direction: column;
    gap: 16px;
`;

const SwitchCard = styled.div`
    padding: 12px 14px;
    background: var(--luminol-hover, #1a1a1a);
    border: 1px solid var(--luminol-border-subtle, transparent);
    border-radius: 8px;
`;

const ModalFooter = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 18px;
    padding-top: 14px;
    border-top: 1px solid var(--luminol-border-subtle, #1f1f1f);
`;

const ModalContent = ({ onRequestClose, ...props }: RequiredModalProps & { onRequestClose: () => void }) => {
    const { isSubmitting } = useFormikContext<Values>();

    return (
        <Modal {...props} dismissable={!isSubmitting} showSpinnerOverlay={isSubmitting}>
            <ModalHeader>
                <HeaderIcon>
                    <LuminolIcon icon={Archive} size={17} reducedMotion={'always'} />
                </HeaderIcon>
                <HeaderText>
                    <h2>Create Server Backup</h2>
                    <p>Generate a compressed archive snapshot of your server files.</p>
                </HeaderText>
            </ModalHeader>
            <Form style={{ margin: 0 }}>
                <FlashMessageRender byKey={'backups:create'} className={'mb-4'} />
                <FieldStack>
                    <Field
                        name={'name'}
                        label={'Backup Name'}
                        placeholder={'Optional label, e.g. Before plugin update'}
                        description={'A friendly name to identify this backup later.'}
                        autoFocus
                    />
                    <FormikFieldWrapper
                        name={'ignored'}
                        label={'Ignored Files & Directories'}
                        description={
                            'One path/glob pattern per line. Leave empty to use .pteroignore in your server root if present.'
                        }
                    >
                        <FormikField as={Textarea} name={'ignored'} rows={4} placeholder={'logs/*\ncache/*'} />
                    </FormikFieldWrapper>
                    <Can action={'backup.delete'}>
                        <SwitchCard>
                            <FormikSwitch
                                name={'isLocked'}
                                label={'Lock Backup'}
                                description={'Prevent accidental or automated deletion until explicitly unlocked.'}
                            />
                        </SwitchCard>
                    </Can>
                </FieldStack>
                <ModalFooter>
                    <Button.Text type={'button'} disabled={isSubmitting} onClick={onRequestClose}>
                        Cancel
                    </Button.Text>
                    <Button type={'submit'} disabled={isSubmitting}>
                        Start Backup
                    </Button>
                </ModalFooter>
            </Form>
        </Modal>
    );
};

export default ({ className }: WithClassname) => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const { clearFlashes, clearAndAddHttpError } = useFlash();
    const [visible, setVisible] = useState(false);
    const { mutate } = getServerBackups();

    useEffect(() => {
        clearFlashes('backups:create');
    }, [visible]);

    const submit = (values: Values, { setSubmitting, resetForm }: FormikHelpers<Values>) => {
        clearFlashes('backups:create');
        createServerBackup(uuid, values)
            .then((backup) => {
                mutate(
                    (data) => ({
                        ...data,
                        items: [backup, ...(data?.items || [])],
                        backupCount: (data?.backupCount || 0) + 1,
                    }),
                    false
                );
                setSubmitting(false);
                setVisible(false);
                window.setTimeout(() => resetForm(), 200);
            })
            .catch((error) => {
                clearAndAddHttpError({ key: 'backups:create', error });
                setSubmitting(false);
            });
    };

    return (
        <>
            <Formik
                onSubmit={submit}
                initialValues={{ name: '', ignored: '', isLocked: false }}
                validationSchema={object().shape({
                    name: string().max(191),
                    ignored: string(),
                    isLocked: boolean(),
                })}
            >
                {({ resetForm }) => (
                    <ModalContent
                        appear
                        visible={visible}
                        onRequestClose={() => setVisible(false)}
                        onDismissed={() => {
                            setVisible(false);
                            resetForm();
                        }}
                    />
                )}
            </Formik>
            <Button className={className} onClick={() => setVisible(true)}>
                Create Backup
            </Button>
        </>
    );
};
