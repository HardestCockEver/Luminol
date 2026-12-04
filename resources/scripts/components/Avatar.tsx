import React, { useEffect, useState } from 'react';
import BoringAvatar, { AvatarProps } from 'boring-avatars';
import { useStoreState } from '@/state/hooks';

const palette = ['#FFAD08', '#EDD75A', '#73B06F', '#0C8F8F', '#587291'];

type Props = Omit<AvatarProps, 'colors'> & {
    src?: string | null;
};

const _Avatar = ({ variant = 'beam', src, size, ...props }: Props) => {
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        setFailed(false);
    }, [src]);

    if (src && !failed) {
        return (
            <img
                src={src}
                alt={''}
                style={{
                    width: size ? `${size}px` : '100%',
                    height: size ? `${size}px` : '100%',
                    objectFit: 'cover',
                    display: 'block',
                }}
                onError={() => setFailed(true)}
            />
        );
    }

    return <BoringAvatar colors={palette} variant={variant} size={size} {...props} />;
};

const _UserAvatar = ({ variant = 'beam', src, ...props }: Omit<Props, 'name'>) => {
    const uuid = useStoreState((state) => state.user.data?.uuid);
    const avatarUrl = useStoreState((state) => state.user.data?.avatarUrl);

    return <_Avatar name={uuid || 'system'} src={src !== undefined ? src : avatarUrl} variant={variant} {...props} />;
};

_Avatar.displayName = 'Avatar';
_UserAvatar.displayName = 'Avatar.User';

const Avatar = Object.assign(_Avatar, {
    User: _UserAvatar,
});

export default Avatar;
