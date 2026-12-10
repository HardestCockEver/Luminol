<?php

return [
    /*
     * Enable or disable captchas
     */
    'enabled' => env('RECAPTCHA_ENABLED', true),

    /*
     * Active CAPTCHA provider: 'recaptcha', 'hcaptcha', or 'turnstile'.
     */
    'provider' => env('CAPTCHA_PROVIDER', 'recaptcha'),

    /*
     * API endpoint for recaptcha checks. You should not edit this.
     */
    'domain' => env('RECAPTCHA_DOMAIN', 'https://www.google.com/recaptcha/api/siteverify'),

    /*
     * Use a custom secret key, we use our public one by default
     */
    'secret_key' => env('RECAPTCHA_SECRET_KEY', '6LcJcjwUAAAAALOcDJqAEYKTDhwELCkzUkNDQ0J5'),
    '_shipped_secret_key' => '6LcJcjwUAAAAALOcDJqAEYKTDhwELCkzUkNDQ0J5',

    /*
     * Use a custom website key, we use our public one by default
     */
    'website_key' => env('RECAPTCHA_WEBSITE_KEY', '6LcJcjwUAAAAAO_Xqjrtj9wWufUpYRnK6BW8lnfn'),
    '_shipped_website_key' => '6LcJcjwUAAAAAO_Xqjrtj9wWufUpYRnK6BW8lnfn',

    /*
     * Domain verification is enabled by default and compares the domain used when solving the captcha
     * as public keys can't have domain verification on google's side enabled (obviously).
     */
    'verify_domain' => true,

    /*
     * hCaptcha configuration.
     */
    'hcaptcha' => [
        'domain' => env('HCAPTCHA_DOMAIN', 'https://api.hcaptcha.com/siteverify'),
        'website_key' => env('HCAPTCHA_WEBSITE_KEY', ''),
        'secret_key' => env('HCAPTCHA_SECRET_KEY', ''),
    ],

    /*
     * Cloudflare Turnstile configuration.
     */
    'turnstile' => [
        'domain' => env('TURNSTILE_DOMAIN', 'https://challenges.cloudflare.com/turnstile/v0/siteverify'),
        'website_key' => env('TURNSTILE_WEBSITE_KEY', ''),
        'secret_key' => env('TURNSTILE_SECRET_KEY', ''),
    ],
];
