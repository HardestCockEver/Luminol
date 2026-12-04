import React, { useState } from 'react';
import Modal from '@/components/elements/Modal';
import { Form, Formik, FormikHelpers } from 'formik';
import Field from '@/components/elements/Field';
import { object, string } from 'yup';
import { Database } from 'lucide';
import styled from 'styled-components/macro';
import createServerDatabase from '@/api/server/databases/createServerDatabase';
import { ServerContext } from '@/state/server';
import { httpErrorToHuman } from '@/api/http';
import FlashMessageRender from '@/components/FlashMessageRender';
import useFlash from '@/plugins/useFlash';
import { Button } from '@/components/elements/button/index';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

interface Values {
    databaseName: string;
    connectionsFrom: string;
}

const schema = object().shape({
    databaseName: string()
        .required('A database name must be provided.')
        .min(3, 'Database name must be at least 3 characters.')
        .max(48, 'Database name must not exceed 48 characters.')
        .matches(
            /^[\w\-.]{3,48}$/,
            'Database name should only contain alphanumeric characters, underscores, dashes, and/or periods.'
        ),
    connectionsFrom: string().matches(/^[\w\-/.%:]+$/, 'A valid host address must be provided.'),
});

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

export default () => {
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const { addError, clearFlashes } = useFlash();
    const [visible, setVisible] = useState(false);

    const appendDatabase = ServerContext.useStoreActions((actions) => actions.databases.appendDatabase);

    const submit = (values: Values, { setSubmitting }: FormikHelpers<Values>) => {
        clearFlashes('database:create');
        createServerDatabase(uuid, {
            databaseName: values.databaseName,
            connectionsFrom: values.connectionsFrom || '%',
        })
            .then((database) => {
                appendDatabase(database);
                setVisible(false);
            })
            .catch((error) => {
                addError({ key: 'database:create', message: httpErrorToHuman(error) });
                setSubmitting(false);
            });
    };

    return (
        <>
            <Formik
                onSubmit={submit}
                initialValues={{ databaseName: '', connectionsFrom: '' }}
                validationSchema={schema}
            >
                {({ isSubmitting, resetForm }) => (
                    <Modal
                        visible={visible}
                        dismissable={!isSubmitting}
                        showSpinnerOverlay={isSubmitting}
                        onDismissed={() => {
                            resetForm();
                            setVisible(false);
                        }}
                    >
                        <ModalHeader>
                            <HeaderIcon>
                                <LuminolIcon icon={Database} size={17} reducedMotion={'always'} />
                            </HeaderIcon>
                            <HeaderText>
                                <h2>Create New Database</h2>
                                <p>Provision a new MySQL database instance for your server.</p>
                            </HeaderText>
                        </ModalHeader>
                        <FlashMessageRender byKey={'database:create'} className={'mb-4'} />
                        <Form style={{ margin: 0 }}>
                            <FieldStack>
                                <Field
                                    type={'string'}
                                    id={'database_name'}
                                    name={'databaseName'}
                                    label={'Database Name'}
                                    placeholder={'e.g. luckperms'}
                                    description={'A descriptive identifier (prefix is added automatically).'}
                                    autoFocus
                                />
                                <Field
                                    type={'string'}
                                    id={'connections_from'}
                                    name={'connectionsFrom'}
                                    label={'Allowed Host / IP'}
                                    placeholder={'% (allow from anywhere)'}
                                    description={'Restrict access to a specific IP/CIDR, or leave blank to allow %.'}
                                />
                            </FieldStack>
                            <ModalFooter>
                                <Button.Text
                                    type={'button'}
                                    disabled={isSubmitting}
                                    onClick={() => {
                                        resetForm();
                                        setVisible(false);
                                    }}
                                >
                                    Cancel
                                </Button.Text>
                                <Button type={'submit'} disabled={isSubmitting}>
                                    Create Database
                                </Button>
                            </ModalFooter>
                        </Form>
                    </Modal>
                )}
            </Formik>
            <Button onClick={() => setVisible(true)}>New Database</Button>
        </>
    );
};
