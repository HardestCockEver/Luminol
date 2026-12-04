export interface AiChatMessage {
    role: 'user' | 'assistant';
    content: string;
}

export interface StreamLuminolAiOptions {
    messages: AiChatMessage[];
    onDelta: (chunk: string) => void;
    signal?: AbortSignal;
}

const readCookie = (name: string): string | null => {
    if (typeof document === 'undefined') return null;
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${escaped}=([^;]*)`));
    if (!match) return null;

    try {
        return decodeURIComponent(match[1]);
    } catch {
        return match[1];
    }
};

const extractErrorMessage = (raw: string, fallback: string): string => {
    try {
        const parsed = JSON.parse(raw);
        if (typeof parsed?.error === 'string' && parsed.error.trim()) {
            return parsed.error.trim();
        }
        if (typeof parsed?.error?.message === 'string' && parsed.error.message.trim()) {
            return parsed.error.message.trim();
        }
        if (Array.isArray(parsed?.errors) && typeof parsed.errors[0]?.detail === 'string') {
            return parsed.errors[0].detail;
        }
        if (typeof parsed?.message === 'string' && parsed.message.trim()) {
            return parsed.message.trim();
        }
    } catch {
        // Ignore malformed JSON and use fallback.
    }

    return fallback;
};

export const streamLuminolAiChat = async ({ messages, onDelta, signal }: StreamLuminolAiOptions): Promise<void> => {
    const sanitized = messages
        .filter((m) => (m.role === 'user' || m.role === 'assistant') && m.content.trim().length > 0)
        .slice(-24)
        .map((m) => ({
            role: m.role,
            content: m.content.slice(0, 12000),
        }));

    const csrfMeta =
        typeof document !== 'undefined'
            ? document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') ?? null
            : null;
    const xsrfCookie = readCookie('XSRF-TOKEN');

    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream, application/json',
        'X-Requested-With': 'XMLHttpRequest',
    };
    if (csrfMeta) {
        headers['X-CSRF-TOKEN'] = csrfMeta;
    }
    if (xsrfCookie) {
        headers['X-XSRF-TOKEN'] = xsrfCookie;
    }

    const response = await fetch('/api/client/ai/chat', {
        method: 'POST',
        credentials: 'same-origin',
        headers,
        body: JSON.stringify({ messages: sanitized }),
        signal,
    });

    if (!response.ok) {
        const errBody = await response.text().catch(() => '');
        throw new Error(extractErrorMessage(errBody, `AI request failed (HTTP ${response.status}).`));
    }

    if (!response.body) {
        const fullText = await response.text();
        if (fullText.trim()) {
            onDelta(fullText);
        }
        return;
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let lineBuffer = '';
    let nonSseBuffer = '';
    let emittedChars = 0;

    const processLine = (rawLine: string) => {
        const line = rawLine.trim();
        if (!line || line.startsWith(':')) return;

        if (!line.startsWith('data:')) {
            nonSseBuffer += `${line}\n`;
            return;
        }

        const payload = line.slice(5).trim();
        if (!payload || payload === '[DONE]') return;

        let parsed: any;
        try {
            parsed = JSON.parse(payload);
        } catch {
            return;
        }

        if (parsed?.error) {
            const errMsg =
                typeof parsed.error === 'string'
                    ? parsed.error
                    : typeof parsed.error?.message === 'string'
                    ? parsed.error.message
                    : 'AI service returned an error.';
            throw new Error(errMsg);
        }

        const delta = parsed?.choices?.[0]?.delta?.content ?? parsed?.choices?.[0]?.message?.content ?? '';
        if (typeof delta === 'string' && delta.length > 0) {
            emittedChars += delta.length;
            onDelta(delta);
        }
    };

    let reading = true;
    while (reading) {
        const { value, done } = await reader.read();
        if (done) {
            reading = false;
            break;
        }

        lineBuffer += decoder.decode(value, { stream: true });
        const lines = lineBuffer.split('\n');
        lineBuffer = lines.pop() ?? '';

        for (const line of lines) {
            processLine(line);
        }
    }

    lineBuffer += decoder.decode();
    if (lineBuffer.trim()) {
        processLine(lineBuffer);
    }

    if (emittedChars === 0 && nonSseBuffer.trim().length > 0) {
        const upstreamErr = extractErrorMessage(nonSseBuffer.trim(), '');
        if (upstreamErr) {
            throw new Error(upstreamErr);
        }
    }
};
