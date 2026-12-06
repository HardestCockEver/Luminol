import React, { useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Search, Shield, UserPlus, X } from 'lucide';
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

const shouldAutoFocusEmail = (): boolean =>
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(pointer: fine) and (min-width: 768px)').matches);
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

const ToolbarBlock = styled.div`
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 16px 0 12px;
`;

const ToolbarRow = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
`;

const ToolbarTitleGroup = styled.div`
    display: inline-flex;
    align-items: center;
    gap: 8px;
`;

const ToolbarTitle = styled.span`
    font-size: 13px;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: var(--luminol-text, #ededed);
`;

const TotalSelectedPill = styled.span<{ $active: boolean }>`
    display: inline-flex;
    align-items: center;
    padding: 1.5px 8px;
    border-radius: 999px;
    font-size: 11.5px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    background: ${(p) => (p.$active ? 'rgba(var(--luminol-primary-rgb), 0.16)' : 'var(--luminol-hover, #242424)')};
    color: ${(p) => (p.$active ? 'var(--luminol-primary-light)' : 'var(--luminol-text-muted, #8a8a8a)')};
`;

const QuickButtons = styled.div`
    display: flex;
    align-items: center;
    gap: 6px;
`;

const MiniAction = styled.button`
    height: 28px;
    padding: 0 10px;
    border-radius: 7px;
    border: 1px solid var(--luminol-border-subtle, transparent);
    background: var(--luminol-hover, #1f1f1f);
    color: var(--luminol-text-secondary, #d4d4d4);
    font-family: inherit;
    font-size: 12px;
    font-weight: 500;
    line-height: 16px;
    cursor: pointer;
    transition: background-color 120ms ease, color 120ms ease, border-color 120ms ease;

    &:hover {
        background: var(--luminol-border-subtle, #2a2a2a);
        border-color: var(--luminol-border, #383838);
        color: var(--luminol-text, #ffffff);
    }
`;

const FilterInputWrap = styled.div`
    position: relative;
    display: flex;
    align-items: center;
`;

const FilterIconSlot = styled.span`
    position: absolute;
    left: 11px;
    display: inline-flex;
    color: var(--luminol-text-muted, #8a8a8a);
    pointer-events: none;
`;

const FilterInput = styled.input`
    width: 100%;
    height: 36px;
    padding: 0 32px 0 34px;
    border-radius: 8px;
    border: 1px solid var(--luminol-border, #383838);
    background: var(--luminol-control, #161616);
    color: var(--luminol-text, #ededed);
    font-family: inherit;
    font-size: 13px;
    transition: border-color 140ms ease, box-shadow 140ms ease;

    @media (max-width: 640px) {
        font-size: 16px;
    }

    &::placeholder {
        color: var(--luminol-text-muted, #787878);
    }

    &:hover {
        border-color: rgba(var(--luminol-primary-rgb), 0.65);
    }

    &:focus {
        border-color: var(--luminol-primary);
        box-shadow: 0 0 0 3px rgba(var(--luminol-primary-rgb), 0.16);
    }
`;

const ClearFilterBtn = styled.button`
    position: absolute;
    right: 6px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    padding: 0;
    border: 0;
    border-radius: 5px;
    background: transparent;
    color: var(--luminol-text-muted, #8a8a8a);
    cursor: pointer;

    &:hover {
        color: var(--luminol-text, #ededed);
        background: var(--luminol-hover, #242424);
    }
`;

const EmptyFilterState = styled.div`
    padding: 28px 16px;
    text-align: center;
    border-radius: 10px;
    border: 1px dashed var(--luminol-border-subtle, #2a2a2a);
    color: var(--luminol-text-muted, #8a8a8a);
    font-size: 13px;
`;

const PermissionsScroll = styled.div`
    display: block;
    max-height: min(52vh, 460px);
    overflow-y: auto;
    overscroll-behavior: contain;
    padding-right: 4px;
    scrollbar-width: thin;
    scrollbar-color: rgba(128, 128, 128, 0.35) transparent;

    & > * + * {
        margin-top: 10px;
    }

    &::-webkit-scrollbar {
        width: 4px;
    }

    &::-webkit-scrollbar-track {
        background: transparent;
    }

    &::-webkit-scrollbar-thumb {
        border: 0;
        border-radius: 999px;
        background: rgba(128, 128, 128, 0.35);
        -webkit-box-shadow: none;
        box-shadow: none;
    }

    @media (max-width: 640px) {
        max-height: min(40dvh, 340px);
        padding-right: 2px;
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
    const [filterQuery, setFilterQuery] = useState('');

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

    const filteredCategories = useMemo(() => {
        const q = filterQuery.trim().toLowerCase();
        return Object.keys(permissions)
            .filter((key) => key !== 'websocket')
            .map((key) => {
                const allKeys = Object.keys(permissions[key].keys);
                const matchedKeys = !q
                    ? allKeys
                    : allKeys.filter((pkey) => {
                          const desc = (permissions[key].keys[pkey] || '').toLowerCase();
                          return (
                              key.toLowerCase().includes(q) ||
                              pkey.toLowerCase().includes(q) ||
                              `${key}.${pkey}`.toLowerCase().includes(q) ||
                              desc.includes(q)
                          );
                      });
                return {
                    key,
                    description: permissions[key].description,
                    allPerms: allKeys.map((pkey) => `${key}.${pkey}`),
                    matchedKeys,
                };
            })
            .filter((group) => group.matchedKeys.length > 0);
    }, [permissions, filterQuery]);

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
                            autoFocus={shouldAutoFocusEmail()}
                        />
                    )}

                    <ToolbarBlock>
                        <ToolbarRow>
                            <ToolbarTitleGroup>
                                <ToolbarTitle>Access Permissions</ToolbarTitle>
                                <TotalSelectedPill
                                    $active={values.permissions.some((p) => !p.startsWith('websocket.'))}
                                >
                                    {values.permissions.filter((p) => !p.startsWith('websocket.')).length} /{' '}
                                    {visibleEditablePermissions.length} selected
                                </TotalSelectedPill>
                            </ToolbarTitleGroup>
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
                        <FilterInputWrap>
                            <FilterIconSlot>
                                <LuminolIcon icon={Search} size={14} reducedMotion={'always'} />
                            </FilterIconSlot>
                            <FilterInput
                                type={'text'}
                                value={filterQuery}
                                onChange={(e) => setFilterQuery(e.currentTarget.value)}
                                placeholder={'Search permissions…'}
                                aria-label={'Filter permissions'}
                            />
                            {filterQuery && (
                                <ClearFilterBtn
                                    type={'button'}
                                    onClick={() => setFilterQuery('')}
                                    aria-label={'Clear permission filter'}
                                >
                                    <LuminolIcon icon={X} size={13} reducedMotion={'always'} />
                                </ClearFilterBtn>
                            )}
                        </FilterInputWrap>
                    </ToolbarBlock>

                    <PermissionsScroll>
                        {filteredCategories.length === 0 ? (
                            <EmptyFilterState>
                                No permissions match &ldquo;{filterQuery.trim()}&rdquo;.
                            </EmptyFilterState>
                        ) : (
                            filteredCategories.map((group) => (
                                <PermissionTitleBox
                                    key={`permission_${group.key}`}
                                    title={group.key}
                                    description={group.description}
                                    isEditable={canEditUser}
                                    permissions={group.matchedKeys.map((pkey) => `${group.key}.${pkey}`)}
                                >
                                    {group.matchedKeys.map((pkey) => (
                                        <PermissionRow
                                            key={`permission_${group.key}.${pkey}`}
                                            permission={`${group.key}.${pkey}`}
                                            disabled={
                                                !canEditUser ||
                                                editablePermissions.indexOf(`${group.key}.${pkey}`) < 0
                                            }
                                        />
                                    ))}
                                </PermissionTitleBox>
                            ))
                        )}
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
    maxWidth: '680px',
})(EditSubuserModal);
