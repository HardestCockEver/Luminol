import React, { useState } from 'react';
import { Database, Trash2 } from 'lucide';
import styled from 'styled-components/macro';
import { LuminolFontAwesomeIcon } from '@/components/elements/Icon';
import { faDatabase, faEye, faTrashAlt } from '@fortawesome/free-solid-svg-icons';
import Modal from '@/components/elements/Modal';
import { Form, Formik, FormikHelpers } from 'formik';
import Field from '@/components/elements/Field';
import { object, string } from 'yup';
import FlashMessageRender from '@/components/FlashMessageRender';
import { ServerContext } from '@/state/server';
import deleteServerDatabase from '@/api/server/databases/deleteServerDatabase';
import { httpErrorToHuman } from '@/api/http';
import RotatePasswordButton from '@/components/server/databases/RotatePasswordButton';
import Can from '@/components/elements/Can';
import { ServerDatabase } from '@/api/server/databases/getServerDatabases';
import useFlash from '@/plugins/useFlash';
import tw from 'twin.macro';
import LegacyButton from '@/components/elements/Button';
import { Button } from '@/components/elements/button/index';
import Label from '@/components/elements/Label';
import Input from '@/components/elements/Input';
import GreyRowBox from '@/components/elements/GreyRowBox';
import CopyOnClick from '@/components/elements/CopyOnClick';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

const ModalHeader = styled.div`
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding-bottom: 14px;
    margin: 0 28px 16px 0;
    border-bottom: 1px solid var(--luminol-border-subtle, #1f1f1f);
`;

const HeaderIcon = styled.div<{ $danger?: boolean }>`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    flex: none;
    border-radius: 8px;
    background: ${(p) => (p.$danger ? 'rgba(244, 63, 94, 0.14)' : 'rgba(var(--luminol-primary-rgb), 0.14)')};
    color: ${(p) => (p.$danger ? '#fb7185' : 'var(--luminol-primary)')};
`;

const HeaderText = styled.div`
    min-width: 0;

    h2,
    h3 {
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

interface Props {
    database: ServerDatabase;
    className?: string;
}

export default ({ database, className }: Props) => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const { addError, clearFlashes } = useFlash();
    const [visible, setVisible] = useState(false);
    const [connectionVisible, setConnectionVisible] = useState(false);

    const appendDatabase = ServerContext.useStoreActions((actions) => actions.databases.appendDatabase);
    const removeDatabase = ServerContext.useStoreActions((actions) => actions.databases.removeDatabase);

    const jdbcConnectionString = `jdbc:mysql://${database.username}${
        database.password ? `:${encodeURIComponent(database.password)}` : ''
    }@${database.connectionString}/${database.name}`;

    const schema = object().shape({
        confirm: string()
            .required('The database name must be provided.')
            .oneOf([database.name.split('_', 2)[1], database.name], 'The database name must be provided.'),
    });

    const submit = (values: { confirm: string }, { setSubmitting }: FormikHelpers<{ confirm: string }>) => {
        clearFlashes();
        deleteServerDatabase(uuid, database.id)
            .then(() => {
                setVisible(false);
                setTimeout(() => removeDatabase(database.id), 150);
            })
            .catch((error) => {
                console.error(error);
                setSubmitting(false);
                addError({ key: 'database:delete', message: httpErrorToHuman(error) });
            });
    };

    return (
        <>
            <Formik onSubmit={submit} initialValues={{ confirm: '' }} validationSchema={schema} isInitialValid={false}>
                {({ isSubmitting, isValid, resetForm }) => (
                    <Modal
                        visible={visible}
                        dismissable={!isSubmitting}
                        showSpinnerOverlay={isSubmitting}
                        onDismissed={() => {
                            setVisible(false);
                            resetForm();
                        }}
                    >
                        <ModalHeader>
                            <HeaderIcon $danger>
                                <LuminolIcon icon={Trash2} size={17} reducedMotion={'always'} />
                            </HeaderIcon>
                            <HeaderText>
                                <h2>Confirm Database Deletion</h2>
                                <p>This action permanently removes the database and all stored records.</p>
                            </HeaderText>
                        </ModalHeader>
                        <FlashMessageRender byKey={'database:delete'} css={tw`mb-4`} />
                        <p css={tw`text-sm`}>
                            Deleting a database is a permanent action and cannot be undone. This will permanently delete
                            the <strong>{database.name}</strong> database and remove all associated data.
                        </p>
                        <Form css={tw`m-0 mt-4`}>
                            <Field
                                type={'text'}
                                id={'confirm_name'}
                                name={'confirm'}
                                label={'Confirm Database Name'}
                                description={'Enter the database name to confirm deletion.'}
                            />
                            <ModalFooter>
                                <Button.Text type={'button'} onClick={() => setVisible(false)}>
                                    Cancel
                                </Button.Text>
                                <Button.Danger type={'submit'} disabled={!isValid}>
                                    Delete Database
                                </Button.Danger>
                            </ModalFooter>
                        </Form>
                    </Modal>
                )}
            </Formik>
            <Modal visible={connectionVisible} onDismissed={() => setConnectionVisible(false)}>
                <ModalHeader>
                    <HeaderIcon>
                        <LuminolIcon icon={Database} size={17} reducedMotion={'always'} />
                    </HeaderIcon>
                    <HeaderText>
                        <h3>Database Connection Details</h3>
                        <p>Credentials and connection endpoints for {database.name}.</p>
                    </HeaderText>
                </ModalHeader>
                <FlashMessageRender byKey={'database-connection-modal'} css={tw`mb-4`} />
                <div css={tw`space-y-4`}>
                    <div>
                        <Label>Endpoint</Label>
                        <CopyOnClick text={database.connectionString}>
                            <Input type={'text'} readOnly value={database.connectionString} />
                        </CopyOnClick>
                    </div>
                    <div>
                        <Label>Connections From</Label>
                        <Input type={'text'} readOnly value={database.allowConnectionsFrom} />
                    </div>
                    <div>
                        <Label>Username</Label>
                        <CopyOnClick text={database.username}>
                            <Input type={'text'} readOnly value={database.username} />
                        </CopyOnClick>
                    </div>
                    <Can action={'database.view_password'}>
                        <div>
                            <Label>Password</Label>
                            <CopyOnClick text={database.password} showInNotification={false}>
                                <Input type={'text'} readOnly value={database.password} />
                            </CopyOnClick>
                        </div>
                    </Can>
                    <div>
                        <Label>JDBC Connection String</Label>
                        <CopyOnClick text={jdbcConnectionString} showInNotification={false}>
                            <Input type={'text'} readOnly value={jdbcConnectionString} />
                        </CopyOnClick>
                    </div>
                </div>
                <ModalFooter>
                    <Can action={'database.update'}>
                        <RotatePasswordButton databaseId={database.id} onUpdate={appendDatabase} />
                    </Can>
                    <Button.Text type={'button'} onClick={() => setConnectionVisible(false)}>
                        Close
                    </Button.Text>
                </ModalFooter>
            </Modal>
            <GreyRowBox $hoverable={false} className={className} css={tw`mb-2`}>
                <div css={tw`hidden md:block`}>
                    <LuminolFontAwesomeIcon icon={faDatabase} fixedWidth />
                </div>
                <div css={tw`flex-1 ml-4`}>
                    <CopyOnClick text={database.name}>
                        <p css={tw`text-base font-medium`}>{database.name}</p>
                    </CopyOnClick>
                </div>
                <div css={tw`ml-8 text-center hidden md:block`}>
                    <CopyOnClick text={database.connectionString}>
                        <p css={tw`text-sm`}>{database.connectionString}</p>
                    </CopyOnClick>
                    <p css={tw`mt-1 text-xs text-neutral-500 select-none`}>Endpoint</p>
                </div>
                <div css={tw`ml-8 text-center hidden md:block`}>
                    <p css={tw`text-sm`}>{database.allowConnectionsFrom}</p>
                    <p css={tw`mt-1 text-xs text-neutral-500 select-none`}>Connections from</p>
                </div>
                <div css={tw`ml-8 text-center hidden md:block`}>
                    <CopyOnClick text={database.username}>
                        <p css={tw`text-sm`}>{database.username}</p>
                    </CopyOnClick>
                    <p css={tw`mt-1 text-xs text-neutral-500 select-none`}>Username</p>
                </div>
                <div css={tw`ml-8`}>
                    <LegacyButton isSecondary css={tw`mr-2`} onClick={() => setConnectionVisible(true)}>
                        <LuminolFontAwesomeIcon icon={faEye} fixedWidth />
                    </LegacyButton>
                    <Can action={'database.delete'}>
                        <LegacyButton color={'red'} isSecondary onClick={() => setVisible(true)}>
                            <LuminolFontAwesomeIcon icon={faTrashAlt} fixedWidth />
                        </LegacyButton>
                    </Can>
                </div>
            </GreyRowBox>
        </>
    );
};
