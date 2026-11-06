declare module '*.jpg';
declare module '*.png';
declare module '*.svg';
declare module '*.css';

declare module 'morphicons' {
    export type IconInput = import('./components/luminol/types').IconInput;
}

declare module 'morphicons/react' {
    import React from 'react';
    import type { IconInput } from 'morphicons';

    export interface MorphIconProps extends React.SVGProps<SVGSVGElement> {
        icon?: IconInput;
        size?: number | string;
        color?: string;
        reducedMotion?: 'never' | 'user' | 'always';
        label?: string;
    }

    export const MorphIcon: React.ForwardRefExoticComponent<MorphIconProps & React.RefAttributes<SVGSVGElement>>;
}

declare module 'react-dom/client' {
    import React from 'react';

    export function createRoot(container: Element | DocumentFragment): {
        render(children: React.ReactNode): void;
        unmount(): void;
    };
}
