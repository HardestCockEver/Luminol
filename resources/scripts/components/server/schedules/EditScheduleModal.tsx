import React, { useContext, useEffect, useState } from 'react';
import { CalendarClock, ChevronDown } from 'lucide';
import styled from 'styled-components/macro';
import { Schedule } from '@/api/server/schedules/getServerSchedules';
import Field from '@/components/elements/Field';
import { Form, Formik, FormikHelpers } from 'formik';
import FormikSwitch from '@/components/elements/FormikSwitch';
import createOrUpdateSchedule from '@/api/server/schedules/createOrUpdateSchedule';
import { ServerContext } from '@/state/server';
import { httpErrorToHuman } from '@/api/http';
import FlashMessageRender from '@/components/FlashMessageRender';
import useFlash from '@/plugins/useFlash';
import { Button } from '@/components/elements/button/index';
import ModalContext from '@/context/ModalContext';
import asModal from '@/hoc/asModal';
import ScheduleCheatsheetCards from '@/components/server/schedules/ScheduleCheatsheetCards';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

interface Props {
    schedule?: Schedule;
}

interface Values {
    name: string;
    dayOfWeek: string;
    month: string;
    dayOfMonth: string;
    hour: string;
    minute: string;
    enabled: boolean;
    onlyWhenOnline: boolean;
}

const PRESETS: Array<{ label: string; cron: Pick<Values, 'minute' | 'hour' | 'dayOfMonth' | 'month' | 'dayOfWeek'> }> =
    [
        {
            label: 'Every 5m',
            cron: { minute: '*/5', hour: '*', dayOfMonth: '*', month: '*', dayOfWeek: '*' },
        },
        {
            label: 'Every 30m',
            cron: { minute: '*/30', hour: '*', dayOfMonth: '*', month: '*', dayOfWeek: '*' },
        },
        {
            label: 'Hourly',
            cron: { minute: '0', hour: '*', dayOfMonth: '*', month: '*', dayOfWeek: '*' },
        },
        {
            label: 'Every 6h',
            cron: { minute: '0', hour: '*/6', dayOfMonth: '*', month: '*', dayOfWeek: '*' },
        },
        {
            label: 'Daily 00:00',
            cron: { minute: '0', hour: '0', dayOfMonth: '*', month: '*', dayOfWeek: '*' },
        },
    ];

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

const CronCard = styled.div`
    margin-top: 16px;
    padding: 14px;
    background: var(--luminol-hover, #1a1a1a);
    border: 1px solid var(--luminol-border-subtle, transparent);
    border-radius: 8px;
`;

const CronTopBar = styled.div`
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 10px;
`;

const CronTitle = styled.span`
    font-size: 13px;
    font-weight: 600;
    letter-spacing: -0.01em;
    color: var(--luminol-text, #ededed);
`;

const CronPreview = styled.span`
    font-family: var(--luminol-ui-font, 'Geist Variable', Geist, system-ui, sans-serif);
    font-variant-numeric: tabular-nums;
    font-size: 12.5px;
    font-weight: 500;
    padding: 2.5px 9px;
    border-radius: 6px;
    background: var(--luminol-surface, #242424);
    border: 1px solid var(--luminol-border-subtle, transparent);
    color: var(--luminol-primary-light);
`;

const PresetRow = styled.div`
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-bottom: 12px;
`;

const PresetChip = styled.button<{ $active?: boolean }>`
    padding: 5px 10px;
    border-radius: 6px;
    border: 1px solid
        ${(props) =>
            props.$active ? 'rgba(var(--luminol-primary-rgb), 0.32)' : 'var(--luminol-border-subtle, transparent)'};
    background: ${(props) =>
        props.$active ? 'rgba(var(--luminol-primary-rgb), 0.2)' : 'var(--luminol-surface, #242424)'};
    color: ${(props) => (props.$active ? 'var(--luminol-text, #ffffff)' : 'var(--luminol-text-secondary, #bdbdbd)')};
    font-size: 12px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    line-height: 16px;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition: background-color 120ms ease, border-color 120ms ease, color 120ms ease;

    &:hover {
        background: ${(props) =>
            props.$active ? 'rgba(var(--luminol-primary-rgb), 0.28)' : 'var(--luminol-border-subtle, #2e2e2e)'};
        color: var(--luminol-text, #ffffff);
    }
`;

const CheatsheetToggle = styled.button<{ $open: boolean }>`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-top: 10px;
    padding: 0;
    border: 0;
    background: transparent;
    color: var(--luminol-text-muted, #9ca3af);
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;

    svg {
        transform: ${(props) => (props.$open ? 'rotate(180deg)' : 'rotate(0deg)')};
        transition: transform 160ms ease;
    }

    &:hover {
        color: var(--luminol-text, #ededed);
    }
`;

const CheatsheetCollapse = styled.div<{ $open: boolean }>`
    display: grid;
    grid-template-rows: ${(props) => (props.$open ? '1fr' : '0fr')};
    opacity: ${(props) => (props.$open ? 1 : 0)};
    pointer-events: ${(props) => (props.$open ? 'auto' : 'none')};
    transition: grid-template-rows 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease;

    @media (prefers-reduced-motion: reduce) {
        transition: none;
    }
`;

const CheatsheetInner = styled.div`
    min-height: 0;
    overflow: hidden;
`;

const SwitchStack = styled.div`
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 14px;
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

const EditScheduleModal = ({ schedule }: Props) => {
    const { addError, clearFlashes } = useFlash();
    const { dismiss } = useContext(ModalContext);

    const uuid = ServerContext.useStoreState((state) => state.server.data!.uuid);
    const appendSchedule = ServerContext.useStoreActions((actions) => actions.schedules.appendSchedule);
    const [showCheatsheet, setShowCheatsheet] = useState(false);

    useEffect(() => {
        return () => {
            clearFlashes('schedule:edit');
        };
    }, []);

    const submit = (values: Values, { setSubmitting }: FormikHelpers<Values>) => {
        clearFlashes('schedule:edit');
        createOrUpdateSchedule(uuid, {
            id: schedule?.id,
            name: values.name,
            cron: {
                minute: values.minute,
                hour: values.hour,
                dayOfWeek: values.dayOfWeek,
                month: values.month,
                dayOfMonth: values.dayOfMonth,
            },
            onlyWhenOnline: values.onlyWhenOnline,
            isActive: values.enabled,
        })
            .then((saved) => {
                setSubmitting(false);
                appendSchedule(saved);
                dismiss();
            })
            .catch((error) => {
                console.error(error);
                setSubmitting(false);
                addError({ key: 'schedule:edit', message: httpErrorToHuman(error) });
            });
    };

    return (
        <Formik
            onSubmit={submit}
            initialValues={
                {
                    name: schedule?.name || '',
                    minute: schedule?.cron.minute || '*/5',
                    hour: schedule?.cron.hour || '*',
                    dayOfMonth: schedule?.cron.dayOfMonth || '*',
                    month: schedule?.cron.month || '*',
                    dayOfWeek: schedule?.cron.dayOfWeek || '*',
                    enabled: schedule?.isActive ?? true,
                    onlyWhenOnline: schedule?.onlyWhenOnline ?? true,
                } as Values
            }
        >
            {({ isSubmitting, values, setValues }) => {
                const cronExpr = `${values.minute} ${values.hour} ${values.dayOfMonth} ${values.month} ${values.dayOfWeek}`;

                return (
                    <Form style={{ margin: 0 }}>
                        <ModalHeader>
                            <HeaderIcon>
                                <LuminolIcon icon={CalendarClock} size={17} reducedMotion={'always'} />
                            </HeaderIcon>
                            <HeaderText>
                                <h3>{schedule ? 'Edit Schedule' : 'Create New Schedule'}</h3>
                                <p>Automate commands, power actions, or backups on a recurring Cron timetable.</p>
                            </HeaderText>
                        </ModalHeader>
                        <FlashMessageRender byKey={'schedule:edit'} className={'mb-4'} />
                        <Field
                            name={'name'}
                            label={'Schedule Name'}
                            placeholder={'e.g. Nightly Restart'}
                            description={'A readable name to identify this schedule.'}
                            autoFocus
                        />

                        <CronCard>
                            <CronTopBar>
                                <CronTitle>Cron Expression</CronTitle>
                                <CronPreview>{cronExpr}</CronPreview>
                            </CronTopBar>
                            <PresetRow>
                                {PRESETS.map((preset) => {
                                    const active =
                                        values.minute === preset.cron.minute &&
                                        values.hour === preset.cron.hour &&
                                        values.dayOfMonth === preset.cron.dayOfMonth &&
                                        values.month === preset.cron.month &&
                                        values.dayOfWeek === preset.cron.dayOfWeek;

                                    return (
                                        <PresetChip
                                            key={preset.label}
                                            type={'button'}
                                            $active={active}
                                            data-luminol-ripple='false'
                                            onClick={() => setValues({ ...values, ...preset.cron })}
                                        >
                                            {preset.label}
                                        </PresetChip>
                                    );
                                })}
                            </PresetRow>
                            <div className={'grid grid-cols-2 sm:grid-cols-5 gap-3'}>
                                <Field name={'minute'} label={'Minute'} />
                                <Field name={'hour'} label={'Hour'} />
                                <Field name={'dayOfMonth'} label={'Day (Month)'} />
                                <Field name={'month'} label={'Month'} />
                                <Field name={'dayOfWeek'} label={'Day (Week)'} />
                            </div>
                            <CheatsheetToggle
                                type={'button'}
                                $open={showCheatsheet}
                                data-luminol-ripple='false'
                                onClick={() => setShowCheatsheet((s) => !s)}
                            >
                                <LuminolIcon icon={ChevronDown} size={14} reducedMotion={'always'} />
                                <span>{showCheatsheet ? 'Hide Cron syntax guide' : 'Show Cron syntax guide'}</span>
                            </CheatsheetToggle>
                            <CheatsheetCollapse $open={showCheatsheet} aria-hidden={!showCheatsheet}>
                                <CheatsheetInner>
                                    <ScheduleCheatsheetCards />
                                </CheatsheetInner>
                            </CheatsheetCollapse>
                        </CronCard>

                        <SwitchStack>
                            <SwitchCard>
                                <FormikSwitch
                                    name={'onlyWhenOnline'}
                                    description={'Skip execution if the server is currently offline.'}
                                    label={'Only When Server Is Online'}
                                />
                            </SwitchCard>
                            <SwitchCard>
                                <FormikSwitch
                                    name={'enabled'}
                                    description={'Run this schedule automatically when triggered.'}
                                    label={'Schedule Enabled'}
                                />
                            </SwitchCard>
                        </SwitchStack>

                        <ModalFooter>
                            <Button.Text type={'button'} disabled={isSubmitting} onClick={dismiss}>
                                Cancel
                            </Button.Text>
                            <Button type={'submit'} disabled={isSubmitting}>
                                {schedule ? 'Save Changes' : 'Create Schedule'}
                            </Button>
                        </ModalFooter>
                    </Form>
                );
            }}
        </Formik>
    );
};

export default asModal<Props>()(EditScheduleModal);
