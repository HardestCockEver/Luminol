<?php

namespace Pterodactyl\Http\Controllers\Api\Client;

use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AiAssistantController extends ClientApiController
{
    /**
     * Streams a chat completion from the configured Luminol AI endpoint.
     */
    public function chat(Request $request): StreamedResponse|JsonResponse
    {
        $validated = $request->validate([
            'messages' => ['required', 'array', 'min:1', 'max:24'],
            'messages.*.role' => ['required', 'string', 'in:user,assistant'],
            'messages.*.content' => ['required', 'string', 'max:12000'],
        ]);

        $user = $request->user();
        $baseUrl = rtrim((string) config('services.luminol_ai.base_url'), '/');
        $apiKey = (string) config('services.luminol_ai.api_key');
        $model = (string) config('services.luminol_ai.model', 'cx/gpt-6.2-sol[1m]');

        $serversSummary = $user->accessibleServers()
            ->with('egg:id,name')
            ->limit(15)
            ->get(['servers.id', 'servers.uuidShort', 'servers.name', 'servers.memory', 'servers.disk', 'servers.cpu', 'servers.egg_id'])
            ->map(function ($srv) {
                $eggName = $srv->egg?->name ?? 'Unknown';

                return sprintf(
                    '- %s (ID: %s, Type: %s, RAM: %dMB, Disk: %dMB, CPU: %d%%)',
                    $srv->name,
                    $srv->uuidShort,
                    $eggName,
                    $srv->memory,
                    $srv->disk,
                    $srv->cpu
                );
            })
            ->implode("\n");

        $systemPrompt = implode("\n", array_filter([
            'You are Luminol AI, a fast, knowledgeable assistant built directly into the Luminol Server Panel.',
            "Current user: {$user->username}.",
            $serversSummary !== '' ? "User's servers on this panel:\n{$serversSummary}" : 'User currently has no servers.',
            'Reply concisely, clearly, and in the same language the user writes in (e.g. Vietnamese or English). Use clean Markdown when helpful.',
        ]));

        $outgoingMessages = [
            ['role' => 'system', 'content' => $systemPrompt],
        ];

        foreach ($validated['messages'] as $msg) {
            $outgoingMessages[] = [
                'role' => $msg['role'],
                'content' => $msg['content'],
            ];
        }

        $payload = json_encode([
            'model' => $model,
            'messages' => $outgoingMessages,
            'stream' => true,
        ], JSON_UNESCAPED_UNICODE);

        $endpoint = "{$baseUrl}/chat/completions";

        return new StreamedResponse(function () use ($endpoint, $apiKey, $payload) {
            if (function_exists('apache_setenv')) {
                @apache_setenv('no-gzip', '1');
            }
            @ini_set('zlib.output_compression', '0');
            @ini_set('implicit_flush', '1');

            while (ob_get_level() > 0) {
                @ob_end_flush();
            }
            ob_implicit_flush(true);

            $ch = curl_init($endpoint);
            curl_setopt_array($ch, [
                CURLOPT_POST => true,
                CURLOPT_HTTPHEADER => [
                    'Content-Type: application/json',
                    'Accept: text/event-stream',
                    "Authorization: Bearer {$apiKey}",
                ],
                CURLOPT_POSTFIELDS => $payload,
                CURLOPT_RETURNTRANSFER => false,
                CURLOPT_TIMEOUT => 120,
                CURLOPT_CONNECTTIMEOUT => 12,
                CURLOPT_WRITEFUNCTION => function ($ch, string $chunk): int {
                    echo $chunk;
                    if (connection_aborted()) {
                        return 0;
                    }
                    flush();

                    return strlen($chunk);
                },
            ]);

            $ok = curl_exec($ch);
            if ($ok === false && !connection_aborted()) {
                $err = curl_error($ch) ?: 'Upstream AI connection failed.';
                echo 'data: ' . json_encode(['error' => $err]) . "\n\n";
                flush();
            }

            curl_close($ch);
        }, 200, [
            'Content-Type' => 'text/event-stream; charset=utf-8',
            'Cache-Control' => 'no-cache, no-transform',
            'Connection' => 'keep-alive',
            'X-Accel-Buffering' => 'no',
        ]);
    }
}
