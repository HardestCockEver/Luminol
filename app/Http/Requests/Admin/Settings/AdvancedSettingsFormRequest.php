<?php

namespace Pterodactyl\Http\Requests\Admin\Settings;

use Illuminate\Validation\Rule;
use Pterodactyl\Http\Requests\Admin\AdminFormRequest;

class AdvancedSettingsFormRequest extends AdminFormRequest
{
    /**
     * Return all the rules to apply to this request's data.
     */
    public function rules(): array
    {
        $isEnabled = $this->input('recaptcha:enabled') === 'true';
        $provider = $this->input('recaptcha:provider', 'recaptcha');

        return [
            'recaptcha:enabled' => 'required|in:true,false',
            'recaptcha:provider' => 'required|in:recaptcha,hcaptcha,turnstile',
            'recaptcha:website_key' => [
                'nullable',
                Rule::requiredIf($isEnabled && $provider === 'recaptcha'),
                'string',
                'max:191',
            ],
            'recaptcha:secret_key' => [
                'nullable',
                Rule::requiredIf($isEnabled && $provider === 'recaptcha'),
                'string',
                'max:191',
            ],
            'recaptcha:hcaptcha:website_key' => [
                'nullable',
                Rule::requiredIf($isEnabled && $provider === 'hcaptcha'),
                'string',
                'max:191',
            ],
            'recaptcha:hcaptcha:secret_key' => [
                'nullable',
                Rule::requiredIf($isEnabled && $provider === 'hcaptcha'),
                'string',
                'max:191',
            ],
            'recaptcha:turnstile:website_key' => [
                'nullable',
                Rule::requiredIf($isEnabled && $provider === 'turnstile'),
                'string',
                'max:191',
            ],
            'recaptcha:turnstile:secret_key' => [
                'nullable',
                Rule::requiredIf($isEnabled && $provider === 'turnstile'),
                'string',
                'max:191',
            ],
            'pterodactyl:guzzle:timeout' => 'required|integer|between:1,60',
            'pterodactyl:guzzle:connect_timeout' => 'required|integer|between:1,60',
            'pterodactyl:client_features:allocations:enabled' => 'required|in:true,false',
            'pterodactyl:client_features:allocations:range_start' => [
                'nullable',
                'required_if:pterodactyl:client_features:allocations:enabled,true',
                'integer',
                'between:1024,65535',
            ],
            'pterodactyl:client_features:allocations:range_end' => [
                'nullable',
                'required_if:pterodactyl:client_features:allocations:enabled,true',
                'integer',
                'between:1024,65535',
                'gt:pterodactyl:client_features:allocations:range_start',
            ],
        ];
    }

    public function attributes(): array
    {
        return [
            'recaptcha:enabled' => 'CAPTCHA Status',
            'recaptcha:provider' => 'CAPTCHA Provider',
            'recaptcha:secret_key' => 'reCAPTCHA Secret Key',
            'recaptcha:website_key' => 'reCAPTCHA Site Key',
            'recaptcha:hcaptcha:secret_key' => 'hCaptcha Secret Key',
            'recaptcha:hcaptcha:website_key' => 'hCaptcha Site Key',
            'recaptcha:turnstile:secret_key' => 'Cloudflare Turnstile Secret Key',
            'recaptcha:turnstile:website_key' => 'Cloudflare Turnstile Site Key',
            'pterodactyl:guzzle:timeout' => 'HTTP Request Timeout',
            'pterodactyl:guzzle:connect_timeout' => 'HTTP Connection Timeout',
            'pterodactyl:client_features:allocations:enabled' => 'Auto Create Allocations Enabled',
            'pterodactyl:client_features:allocations:range_start' => 'Starting Port',
            'pterodactyl:client_features:allocations:range_end' => 'Ending Port',
        ];
    }
}
