import React, { useContext, useEffect, useRef } from 'react';
import { Shield, UserPlus } from 'lucide';
import styled from 'styled-components/macro';
import { Subuser } from '@/state/server/subusers';
import { Form, Formik } from 'formik';
import { array, object, string } from 'yup';
import Field from '@/components/elements/Field';
import { Actions, useStoreActions, useStoreState } from 'easy-peasy';
import { ApplicationStore } from '@/state';
import createOrUpdateSubuser from '@/api/server/users/createOrUpdateSubuser';
import { ServerContext } from '@/state/server';
import FlashMessageRender from '@/components/FlashMessageRender';
import Can from '@/components/elements/Can';
import { usePermissions } from '@/plugins/usePermissions';
import { useDeepCompareMemo } from '@/plugins/useDeepCompareMemo';
import { Button } from '@/components/elements/button/index';
import PermissionTitleBox from '@/components/server/users/PermissionTitleBox';
import asModal from '@/hoc/asModal';
import PermissionRow from '@/components/server/users/PermissionRow';
import ModalContext from '@/context/ModalContext';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

type Props = {
    subuser?: Subuser;
};

interface Values {
    email: string;
    permissions: string[];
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
        overflow-wrap: anywhere;
    }

    p {
        margin: 3px 0 0;
        color: var(--luminol-text-muted, #9ca3af);
        font-size: 13px;
        line-height: 18px;
    }
`;

const NoticeBanner = styled.div`
    margin-bottom: 14px;
    padding: 10px 12px;
    background: rgba(var(--luminol-primary-rgb), 0.1);
    border: 0;
    border-radius: 8px;
    color: var(--luminol-text-secondary, #d4d4d4);
    font-size: 12.5px;
    line-height: 18px;
`;

const ToolbarRow = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin: 16px 0 10px;
`;

const ToolbarTitle = styled.span`
    font-size: 12px;
    font-weight: 600;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--luminol-text-muted, #a3a3a3);
`;

const QuickButtons = styled.div`
    display: flex;
    align-items: center;
    gap: 6px;
`;

const MiniAction = styled.button`
    padding: 5px 10px;
    border-radius: 6px;
    border: 1px solid var(--luminol-border-subtle, transparent);
    background: var(--luminol-hover, #1f1f1f);
    color: var(--luminol-text-secondary, #d4d4d4);
    font-size: 12px;
    line-height: 16px;
    cursor: pointer;
    transition: background-color 120ms ease, color 120ms ease;

    &:hover {
        background: var(--luminol-border-subtle, #2a2a2a);
        color: var(--luminol-text, #ffffff);
    }
`;

const CategoryDesc = styled.p`
    margin: 0 0 10px;
    font-size: 12.5px;
    line-height: 18px;
    color: var(--luminol-text-muted, #8f8f8f);
`;

const PermissionsScroll = styled.div`
    display: flex;
    flex-direction: column;
    gap: 12px;
    max-height: min(56vh, 480px);
    overflow-y: auto;
    padding-right: 2px;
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

const EditSubuserModal = ({ subuser }: Props) => {
    const ref = useRef<HTMLHeadingElement>(null);
    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const appendSubuser = ServerContext.useStoreActions((actions) => actions.subusers.appendSubuser);
    const { clearFlashes, clearAndAddHttpError } = useStoreActions(
        (actions: Actions<ApplicationStore>) => actions.flashes
    );
    const { dismiss, setPropOverrides } = useContext(ModalContext);

    const isRootAdmin = useStoreState((state) => state.user.data!.rootAdmin);
    const permissions = useStoreState((state) => state.permissions.data);
    const loggedInPermissions = ServerContext.useStoreState((state) => state.server.permissions);
    const [canEditUser] = usePermissions(subuser ? ['user.update'] : ['user.create']);

    const editablePermissions = useDeepCompareMemo(() => {
        const cleaned = Object.keys(permissions).map((key) =>
            Object.keys(permissions[key].keys).map((pkey) => `${key}.${pkey}`)
        );

        const list: string[] = ([] as string[]).concat.apply([], Object.values(cleaned));

        if (isRootAdmin || loggedInPermissions.includes('*')) {
            return list;
        }

        return list.filter((key) => loggedInPermissions.indexOf(key) >= 0);
    }, [isRootAdmin, permissions, loggedInPermissions]);

    const visibleEditablePermissions = useDeepCompareMemo(
        () => editablePermissions.filter((perm) => !perm.startsWith('websocket.')),
        [editablePermissions]
    );

    const submit = (values: Values) => {
        setPropOverrides({ showSpinnerOverlay: true });
        clearFlashes('user:edit');

        createOrUpdateSubuser(uuid, values, subuser)
            .then((saved) => {
                appendSubuser(saved);
                dismiss();
            })
            .catch((error) => {
                console.error(error);
                setPropOverrides(null);
                clearAndAddHttpError({ key: 'user:edit', error });

                if (ref.current) {
                    ref.current.scrollIntoView();
                }
            });
    };

    useEffect(
        () => () => {
            clearFlashes('user:edit');
        },
        []
    );

    return (
        <Formik
            onSubmit={submit}
            initialValues={
                {
                    email: subuser?.email || '',
                    permissions: subuser?.permissions || [],
                } as Values
            }
            validationSchema={object().shape({
                email: string()
                    .max(191, 'Email addresses must not exceed 191 characters.')
                    .email('A valid email address must be provided.')
                    .required('A valid email address must be provided.'),
                permissions: array().of(string()),
            })}
        >
            {({ values, setFieldValue }) => (
                <Form style={{ margin: 0 }}>
                    <ModalHeader>
                        <HeaderIcon>
                            <LuminolIcon icon={subuser ? Shield : UserPlus} size={17} reducedMotion={'always'} />
                        </HeaderIcon>
                        <HeaderText>
                            <h2 ref={ref}>
                                {subuser
                                    ? `${canEditUser ? 'Manage' : 'View'} Subuser Permissions`
                                    : 'Invite New Subuser'}
                            </h2>
                            <p>
                                {subuser
                                    ? `Configuring access scopes for ${subuser.email}.`
                                    : 'Grant granular server management permissions to another user.'}
                            </p>
                        </HeaderText>
                    </ModalHeader>

                    <FlashMessageRender byKey={'user:edit'} className={'mb-4'} />

                    {!isRootAdmin && !loggedInPermissions.includes('*') && (
                        <NoticeBanner>
                            Only permissions currently assigned to your own account can be granted to other users.
                        </NoticeBanner>
                    )}

                    {!subuser && (
                        <Field
                            name={'email'}
                            label={'User Email Address'}
                            placeholder={'user@example.com'}
                            description={'Enter the email address of the user you want to invite to this server.'}
                            autoFocus
                        />
                    )}

                    <ToolbarRow>
                        <ToolbarTitle>
                            Permissions ({values.permissions.filter((p) => !p.startsWith('websocket.')).length}{' '}
                            selected)
                        </ToolbarTitle>
                        {canEditUser && (
                            <QuickButtons>
                                <MiniAction
                                    type={'button'}
                                    data-luminol-ripple='false'
                                    onClick={() => setFieldValue('permissions', visibleEditablePermissions)}
                                >
                                    Select All
                                </MiniAction>
                                <MiniAction
                                    type={'button'}
                                    data-luminol-ripple='false'
                                    onClick={() => setFieldValue('permissions', [])}
                                >
                                    Clear
                                </MiniAction>
                            </QuickButtons>
                        )}
                    </ToolbarRow>

                    <PermissionsScroll>
                        {Object.keys(permissions)
                            .filter((key) => key !== 'websocket')
                            .map((key) => (
                                <PermissionTitleBox
                                    key={`permission_${key}`}
                                    title={key}
                                    isEditable={canEditUser}
                                    permissions={Object.keys(permissions[key].keys).map((pkey) => `${key}.${pkey}`)}
                                >
                                    <CategoryDesc>{permissions[key].description}</CategoryDesc>
                                    {Object.keys(permissions[key].keys).map((pkey) => (
                                        <PermissionRow
                                            key={`permission_${key}.${pkey}`}
                                            permission={`${key}.${pkey}`}
                                            disabled={!canEditUser || editablePermissions.indexOf(`${key}.${pkey}`) < 0}
                                        />
                                    ))}
                                </PermissionTitleBox>
                            ))}
                    </PermissionsScroll>

                    <ModalFooter>
                        <Button.Text type={'button'} onClick={dismiss}>
                            {canEditUser ? 'Cancel' : 'Close'}
                        </Button.Text>
                        <Can action={subuser ? 'user.update' : 'user.create'}>
                            <Button type={'submit'}>{subuser ? 'Save Changes' : 'Invite User'}</Button>
                        </Can>
                    </ModalFooter>
                </Form>
            )}
        </Formik>
    );
};

export default asModal<Props>({
    top: false,
})(EditSubuserModal);
