const defaultTheme = require('tailwindcss/defaultTheme');
const luminol = require('./resources/scripts/assets/luminol-colors.json');

// Legacy client utilities use gray/neutral interchangeably; keep both achromatic and
// aligned with the component palette so older screens do not retain blue-gray surfaces.
const withLuminolVar = (varName) => ({ opacityVariable, opacityValue }) => {
    if (opacityValue !== undefined) {
        return `rgba(var(${varName}), ${opacityValue})`;
    }
    if (opacityVariable !== undefined) {
        return `rgba(var(${varName}), var(${opacityVariable}, 1))`;
    }
    return `rgb(var(${varName}))`;
};

// Dynamic semantic gray/neutral scale: dark-first by default, inverted cleanly in Light Mode via GlobalStylesheet.
const gray = {
    50: withLuminolVar('--luminol-gray-50'),
    100: withLuminolVar('--luminol-gray-100'),
    200: withLuminolVar('--luminol-gray-200'),
    300: withLuminolVar('--luminol-gray-300'),
    400: withLuminolVar('--luminol-gray-400'),
    500: withLuminolVar('--luminol-gray-500'),
    600: withLuminolVar('--luminol-gray-600'),
    700: withLuminolVar('--luminol-gray-700'),
    800: withLuminolVar('--luminol-gray-800'),
    900: withLuminolVar('--luminol-gray-900'),
    950: withLuminolVar('--luminol-gray-950'),
};

module.exports = {
    content: [
        './resources/scripts/**/*.{js,ts,tsx}',
    ],
    theme: {
        extend: {
            fontFamily: {
                sans: ['var(--luminol-ui-font)', '"Geist Variable"', 'Geist', '"Inter Variable"', 'Inter', ...defaultTheme.fontFamily.sans],
                header: ['var(--luminol-ui-font)', '"Geist Variable"', 'Geist', '"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
                mono: ['var(--luminol-code-font)', '"JetBrains Mono Variable"', '"JetBrains Mono"', ...defaultTheme.fontFamily.mono],
            },
            colors: {
                black: withLuminolVar('--luminol-gray-950'),
                // "primary" and "neutral" are deprecated, prefer the use of "blue" and "gray"
                // in new code.
                primary: luminol.accent,
                blue: luminol.accent,
                sky: luminol.accent,
                gray: gray,
                neutral: gray,
                cyan: luminol.accent,
            },
            fontSize: {
                '2xs': '0.625rem',
                // Typography table: small text is 13px / 18px, body is 16px / 24px.
                sm: ['13px', '18px'],
                base: ['16px', '24px'],
            },
            transitionDuration: {
                250: '250ms',
            },
            borderColor: theme => ({
                default: theme('colors.neutral.400', 'currentColor'),
            }),
        },
    },
    plugins: [
        require('@tailwindcss/line-clamp'),
        require('@tailwindcss/forms')({
            strategy: 'class',
        }),
    ]
};
