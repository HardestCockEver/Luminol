import styled from 'styled-components/macro';

const Label = styled.label<{ isLight?: boolean }>`
    display: block;
    margin: 0 0 6px;
    font-family: var(--luminol-ui-font, 'Geist Variable', Geist, system-ui, sans-serif);
    font-size: 13px;
    font-weight: 500;
    line-height: 18px;
    letter-spacing: -0.01em;
    text-transform: none;
    color: ${(props) => (props.isLight ? '#18181b' : 'var(--luminol-text, #ededed)')};
`;

export default Label;
