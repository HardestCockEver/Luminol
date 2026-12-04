import React from 'react';
import Modal, { RequiredModalProps } from '@/components/elements/Modal';
import { Form, Formik, FormikHelpers } from 'formik';
import { object, string } from 'yup';
import Field from '@/components/elements/Field';
import { ServerContext } from '@/state/server';
import { join } from 'pathe';
import styled from 'styled-components/macro';
import { Button } from '@/components/elements/button/index';

type Props = RequiredModalProps & {
    onFileNamed: (name: string) => void;
};

interface Values {
    fileName: string;
}

const ModalHeader = styled.div`
    margin: 0 28px 14px 0;

    h3 {
        margin: 0;
        color: var(--luminol-text, #ededed);
        font-size: 16px;
        font-weight: 600;
        line-height: 22px;
    }

    p {
        margin: 4px 0 0;
        color: var(--luminol-text-muted, #a3a3a3);
        font-size: 13px;
        line-height: 18px;
    }
`;

const ActionFooter = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 16px;
    padding-top: 14px;
    border-top: 1px solid var(--luminol-border-subtle, #2a2a2a);
`;

export default ({ onFileNamed, onDismissed, ...props }: Props) => {
    const directory = ServerContext.useStoreState((state) => state.files.directory);

    const submit = (values: Values, { setSubmitting }: FormikHelpers<Values>) => {
        onFileNamed(join(directory, values.fileName));
        setSubmitting(false);
    };

    return (
        <Formik
            onSubmit={submit}
            initialValues={{ fileName: '' }}
            validationSchema={object().shape({
                fileName: string().required().min(1),
            })}
        >
            {({ resetForm, values }) => {
                const handleClose = () => {
                    resetForm();
                    onDismissed();
                };

                return (
                    <Modal onDismissed={handleClose} {...props}>
                        <Form style={{ margin: 0 }}>
                            <ModalHeader>
                                <h3>Create File</h3>
                                <p>Enter the name that this file should be saved as.</p>
                            </ModalHeader>
                            <Field id={'fileName'} name={'fileName'} label={'File Name'} autoFocus />
                            <ActionFooter>
                                <Button.Text type={'button'} onClick={handleClose}>
                                    Cancel
                                </Button.Text>
                                <Button type={'submit'} disabled={!values.fileName.trim()}>
                                    Create File
                                </Button>
                            </ActionFooter>
                        </Form>
                    </Modal>
                );
            }}
        </Formik>
    );
};
