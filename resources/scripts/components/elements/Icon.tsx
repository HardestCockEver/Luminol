import React from 'react';
import type { CSSProperties } from 'react';
import type { IconDefinition } from '@fortawesome/fontawesome-svg-core';
import {
    Archive,
    ArrowLeft,
    CalendarDays,
    ChevronsLeft,
    ChevronsRight,
    CircleArrowDown,
    Clock,
    CloudDownload,
    CloudUpload,
    Code,
    Copy,
    Cpu,
    Database,
    Download,
    Ellipsis,
    EthernetPort,
    ExternalLink,
    Eye,
    FileArchive,
    FileCode,
    FileInput,
    FileText,
    Folder,
    HardDrive,
    KeyRound,
    Lock,
    MemoryStick,
    Network,
    PackageOpen,
    Pencil,
    RefreshCw,
    Search,
    Server,
    ToggleRight,
    Trash2,
    TriangleAlert,
    Unlock,
    UnlockKeyhole,
    UserRoundCheck,
    Wifi,
} from 'lucide';
import type { IconInput } from '@/components/luminol/types';
import { LuminolIcon } from '@/components/luminol/LuminolTheme';

interface Props extends Omit<React.ComponentProps<typeof LuminolIcon>, 'icon' | 'size' | 'color'> {
    icon: IconDefinition;
    className?: string;
    style?: CSSProperties;
    fixedWidth?: boolean;
    size?: string | number;
    color?: string;
}

const icons: Record<string, IconInput> = {
    'angle-double-left': ChevronsLeft,
    'angle-double-right': ChevronsRight,
    archive: Archive,
    'arrow-circle-down': CircleArrowDown,
    'arrow-left': ArrowLeft,
    'calendar-alt': CalendarDays,
    clock: Clock,
    'cloud-download-alt': CloudDownload,
    'cloud-upload-alt': CloudUpload,
    code: Code,
    copy: Copy,
    cpu: Cpu,
    database: Database,
    download: Download,
    'ellipsis-h': Ellipsis,
    ethernet: EthernetPort,
    'exclamation-triangle': TriangleAlert,
    'external-link-alt': ExternalLink,
    eye: Eye,
    'file-alt': FileText,
    'file-archive': FileArchive,
    'file-code': FileCode,
    'file-download': Download,
    'file-import': FileInput,
    folder: Folder,
    hdd: HardDrive,
    key: KeyRound,
    'level-up-alt': ArrowLeft,
    lock: Lock,
    memory: MemoryStick,
    microchip: Cpu,
    'network-wired': Network,
    'pencil-alt': Pencil,
    search: Search,
    server: Server,
    'sync-alt': RefreshCw,
    'toggle-on': ToggleRight,
    'trash-alt': Trash2,
    unlock: Unlock,
    'unlock-alt': UnlockKeyhole,
    'user-lock': UserRoundCheck,
    wifi: Wifi,
    'box-open': PackageOpen,
};

const getSize = (size?: string | number) => {
    if (typeof size === 'number') return size;

    switch (size) {
        case 'xs':
            return 12;
        case 'sm':
            return 14;
        case 'lg':
            return 18;
        case '2x':
            return 32;
        case '3x':
            return 48;
        case '4x':
            return 64;
        case '5x':
            return 80;
        default:
            return 16;
    }
};

const resolveIcon = (icon: IconDefinition) => icons[icon.iconName] || TriangleAlert;

const Icon = ({ icon, className, style, fixedWidth, size, color, ...props }: Props) => (
    <LuminolIcon
        {...props}
        icon={resolveIcon(icon)}
        size={getSize(size)}
        color={color || 'currentColor'}
        className={className}
        style={{ ...(fixedWidth ? { width: getSize(size), flexShrink: 0 } : {}), ...style }}
    />
);

export const LuminolFontAwesomeIcon = Icon;
export default Icon;
