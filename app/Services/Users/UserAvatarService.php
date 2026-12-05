<?php

namespace Pterodactyl\Services\Users;

use Illuminate\Support\Str;
use Pterodactyl\Models\User;
use Illuminate\Http\UploadedFile;
use Pterodactyl\Exceptions\DisplayException;

class UserAvatarService
{
    public const UPLOAD_DIR = 'uploads/avatars';
    public const MAX_SIZE_BYTES = 4 * 1024 * 1024;
    public const TARGET_DIMENSION = 256;

    public const DEFAULT_PREFERENCES = [
        'theme' => 'dark',
        'sidebarStyle' => 'default',
        'quantumGlass' => false,
        'visualMode' => 'modern',
        'highContrast' => 'off',
        'keepErrorsUntilDismissed' => true,
        'chatWidth' => 'default',
        'uiFont' => 'inter',
        'uiFontSize' => 13,
        'editorFont' => 'system',
        'editorFontSize' => 13,
        'editorLineWrap' => true,
    ];

    private const BEAM_PALETTE = ['#FFAD08', '#EDD75A', '#73B06F', '#0C8F8F', '#587291'];

    /**
     * Validate, center-crop, resize, and store a user's avatar image.
     *
     * @throws DisplayException
     */
    public function store(User $user, UploadedFile $file): User
    {
        if (!$file->isValid()) {
            throw new DisplayException('The uploaded avatar file is invalid.');
        }

        if ($file->getSize() > self::MAX_SIZE_BYTES) {
            throw new DisplayException('Avatar image must not exceed 4 MB.');
        }

        $realPath = $file->getRealPath();
        if (!$realPath || !is_readable($realPath)) {
            throw new DisplayException('Unable to read the uploaded avatar image.');
        }

        $info = @getimagesize($realPath);
        if (!is_array($info) || empty($info[0]) || empty($info[1])) {
            throw new DisplayException('Uploaded file must be a valid PNG, JPEG, WebP, or GIF image.');
        }

        [$width, $height, $imageType] = $info;
        $allowedTypes = [IMAGETYPE_JPEG, IMAGETYPE_PNG, IMAGETYPE_WEBP, IMAGETYPE_GIF];
        if (!in_array($imageType, $allowedTypes, true)) {
            throw new DisplayException('Only PNG, JPEG, WebP, and GIF images are supported.');
        }

        if ($width > 4096 || $height > 4096) {
            throw new DisplayException('Image dimensions must not exceed 4096x4096 pixels.');
        }

        $rawBytes = @file_get_contents($realPath);
        if ($rawBytes === false) {
            throw new DisplayException('Unable to process the uploaded image.');
        }

        $source = @imagecreatefromstring($rawBytes);
        if ($source === false) {
            throw new DisplayException('Failed to decode the uploaded avatar image.');
        }

        $cropSize = min($width, $height);
        $srcX = (int) floor(($width - $cropSize) / 2);
        $srcY = (int) floor(($height - $cropSize) / 2);
        $targetSize = min(self::TARGET_DIMENSION, max(64, $cropSize));

        $canvas = imagecreatetruecolor($targetSize, $targetSize);
        imagealphablending($canvas, false);
        imagesavealpha($canvas, true);
        $transparent = imagecolorallocatealpha($canvas, 0, 0, 0, 127);
        imagefilledrectangle($canvas, 0, 0, $targetSize, $targetSize, $transparent);

        imagecopyresampled(
            $canvas,
            $source,
            0,
            0,
            $srcX,
            $srcY,
            $targetSize,
            $targetSize,
            $cropSize,
            $cropSize
        );

        $directory = public_path(self::UPLOAD_DIR);
        if (!is_dir($directory) && !@mkdir($directory, 0755, true) && !is_dir($directory)) {
            imagedestroy($source);
            imagedestroy($canvas);
            throw new DisplayException('Unable to create the avatar upload directory.');
        }

        $useWebp = function_exists('imagewebp');
        $extension = $useWebp ? 'webp' : 'png';
        $filename = sprintf('%s-%s.%s', $user->uuid, Str::lower(Str::random(10)), $extension);
        $relativePath = self::UPLOAD_DIR . '/' . $filename;
        $fullPath = public_path($relativePath);

        $saved = $useWebp
            ? @imagewebp($canvas, $fullPath, 90)
            : @imagepng($canvas, $fullPath, 6);

        imagedestroy($source);
        imagedestroy($canvas);

        if (!$saved || !is_file($fullPath)) {
            throw new DisplayException('Unable to write processed avatar image to disk.');
        }

        @chmod($fullPath, 0644);

        $previous = $user->avatar_path;
        $user->forceFill(['avatar_path' => $relativePath])->save();

        if ($previous && $previous !== $relativePath) {
            $this->deleteFileOnly($previous);
        }

        return $user->refresh();
    }

    /**
     * Remove a user's custom avatar and revert to the default avatar.
     */
    public function remove(User $user): User
    {
        $previous = $user->avatar_path;
        if ($previous) {
            $user->forceFill(['avatar_path' => null])->save();
            $this->deleteFileOnly($previous);
        }

        return $user->refresh();
    }

    /**
     * Safely delete an avatar file inside public/uploads/avatars.
     */
    public function deleteFileOnly(?string $avatarPath): void
    {
        if (!$avatarPath) {
            return;
        }

        $normalized = ltrim($avatarPath, '/');
        if (!str_starts_with($normalized, self::UPLOAD_DIR . '/')) {
            return;
        }

        $baseDir = realpath(public_path(self::UPLOAD_DIR));
        $target = realpath(public_path($normalized));

        if ($baseDir && $target && str_starts_with($target, $baseDir . DIRECTORY_SEPARATOR) && is_file($target)) {
            @unlink($target);
        }
    }

    /**
     * Normalize and validate a Luminol preferences payload.
     */
    public static function sanitizePreferences(array $input, ?array $existing = null): array
    {
        $base = array_merge(self::DEFAULT_PREFERENCES, is_array($existing) ? $existing : []);

        $theme = $input['theme'] ?? $base['theme'];
        $sidebarStyle = $input['sidebarStyle'] ?? $base['sidebarStyle'];
        $visualMode = $input['visualMode'] ?? $base['visualMode'];
        $highContrast = $input['highContrast'] ?? $base['highContrast'];
        $chatWidth = $input['chatWidth'] ?? $base['chatWidth'];
        $uiFont = $input['uiFont'] ?? $base['uiFont'];
        $editorFont = $input['editorFont'] ?? $base['editorFont'];

        $quantumGlass = array_key_exists('quantumGlass', $input)
            ? filter_var($input['quantumGlass'], FILTER_VALIDATE_BOOLEAN)
            : (bool) ($base['quantumGlass'] ?? false);

        $keepErrors = array_key_exists('keepErrorsUntilDismissed', $input)
            ? filter_var($input['keepErrorsUntilDismissed'], FILTER_VALIDATE_BOOLEAN)
            : (bool) $base['keepErrorsUntilDismissed'];

        $lineWrap = array_key_exists('editorLineWrap', $input)
            ? filter_var($input['editorLineWrap'], FILTER_VALIDATE_BOOLEAN)
            : (bool) $base['editorLineWrap'];

        $uiFontSize = isset($input['uiFontSize']) && is_numeric($input['uiFontSize'])
            ? max(12, min(16, (int) round((float) $input['uiFontSize'])))
            : (int) $base['uiFontSize'];

        $editorFontSize = isset($input['editorFontSize']) && is_numeric($input['editorFontSize'])
            ? max(11, min(20, (int) round((float) $input['editorFontSize'])))
            : (int) $base['editorFontSize'];

        return [
            'theme' => in_array($theme, ['system', 'dark', 'oled', 'light'], true) ? $theme : 'dark',
            'sidebarStyle' => in_array($sidebarStyle, ['default', 'simple'], true) ? $sidebarStyle : 'default',
            'quantumGlass' => $quantumGlass,
            'visualMode' => in_array($visualMode, ['modern', 'optimize'], true) ? $visualMode : 'modern',
            'highContrast' => in_array($highContrast, ['off', 'system', 'on'], true) ? $highContrast : 'off',
            'keepErrorsUntilDismissed' => $keepErrors,
            'chatWidth' => in_array($chatWidth, ['compact', 'default', 'wide', 'full'], true) ? $chatWidth : 'default',
            'uiFont' => in_array($uiFont, ['inter', 'geist', 'system'], true) ? $uiFont : 'inter',
            'uiFontSize' => $uiFontSize,
            'editorFont' => in_array($editorFont, ['system', 'roboto-mono', 'jetbrains-mono'], true)
                ? $editorFont
                : 'system',
            'editorFontSize' => $editorFontSize,
            'editorLineWrap' => $lineWrap,
        ];
    }

    /**
     * Generate a deterministic Beam-style SVG data URI matching Luminol's React <Avatar /> palette.
     */
    public static function generateBeamSvgDataUri(string $seed): string
    {
        $hash = crc32($seed !== '' ? $seed : 'system');
        $count = count(self::BEAM_PALETTE);

        $wrapperColor = self::BEAM_PALETTE[$hash % $count];
        $backgroundColor = self::BEAM_PALETTE[(($hash >> 3) + 1) % $count];
        $faceColor = in_array($wrapperColor, ['#FFAD08', '#EDD75A'], true) ? '#000000' : '#FFFFFF';

        $preTranslateX = (($hash >> 5) % 11) - 5;
        $preTranslateY = (($hash >> 8) % 11) - 5;
        $rotate = (($hash >> 11) % 31) - 15;
        $isCircle = (($hash >> 14) & 1) === 1;
        $isMouthOpen = (($hash >> 15) & 1) === 1;
        $eyeSpread = (($hash >> 16) % 5) - 2;
        $mouthSpread = (($hash >> 19) % 5) - 1;
        $faceRotate = (($hash >> 22) % 15) - 7;

        $rx = $isCircle ? 36 : 6;
        $mouth = $isMouthOpen
            ? sprintf('<path d="M15 %d c2 1 4 1 6 0" stroke="%s" fill="none" stroke-linecap="round"/>', 19 + $mouthSpread, $faceColor)
            : sprintf('<path d="M13,%d a1,0.75 0 0,0 10,0" fill="%s"/>', 19 + $mouthSpread, $faceColor);

        $svg = sprintf(
            '<svg viewBox="0 0 36 36" fill="none" role="img" xmlns="http://www.w3.org/2000/svg" width="80" height="80">'
            . '<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="36" height="36"><rect width="36" height="36" rx="72" fill="#FFFFFF"/></mask>'
            . '<g mask="url(#m)">'
            . '<rect width="36" height="36" fill="%s"/>'
            . '<rect x="0" y="0" width="36" height="36" transform="translate(%d %d) rotate(%d 18 18) scale(1.1)" fill="%s" rx="%d"/>'
            . '<g transform="translate(%d %d) rotate(%d 18 18)">'
            . '%s'
            . '<rect x="%d" y="14" width="1.5" height="2" rx="1" fill="%s"/>'
            . '<rect x="%d" y="14" width="1.5" height="2" rx="1" fill="%s"/>'
            . '</g></g></svg>',
            $backgroundColor,
            $preTranslateX,
            $preTranslateY,
            $rotate,
            $wrapperColor,
            $rx,
            (int) round($preTranslateX / 2),
            (int) round($preTranslateY / 2),
            $faceRotate,
            $mouth,
            14 - $eyeSpread,
            $faceColor,
            20 + $eyeSpread,
            $faceColor
        );

        return 'data:image/svg+xml;utf8,' . rawurlencode($svg);
    }
}
