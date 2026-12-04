import { Model, UUID } from '@/api/definitions';
import { SubuserPermission } from '@/state/server/subusers';

export interface User extends Model {
    uuid: string;
    username: string;
    email: string;
    image: string | null;
    twoFactorEnabled: boolean;
    createdAt: Date;
    permissions: SubuserPermission[];
    can(permission: SubuserPermission): boolean;
}

export interface SSHKey extends Model {
    name: string;
    publicKey: string;
    fingerprint: string;
    createdAt: Date;
}

export interface Passkey extends Model {
    id: number;
    name: string;
    credentialId: string;
    transports: string[];
    backupEligible: boolean;
    backupState: boolean;
    createdAt: Date;
    lastUsedAt: Date | null;
}

export interface ActivityLog extends Model<'actor'> {
    id: string;
    batch: UUID | null;
    event: string;
    ip: string | null;
    isApi: boolean;
    description: string | null;
    properties: Record<string, string | unknown>;
    hasAdditionalMetadata: boolean;
    timestamp: Date;
    relationships: {
        actor: User | null;
    };
}
