<?php

namespace Pterodactyl\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;

class SendPasswordReset extends Notification implements ShouldQueue
{
    use Queueable;

    /**
     * Create a new notification instance.
     */
    public function __construct(public string $token)
    {
    }

    /**
     * Get the notification's delivery channels.
     */
    public function via(): array
    {
        return ['mail'];
    }

    /**
     * Get the mail representation of the notification.
     */
    public function toMail(mixed $notifiable): MailMessage
    {
        $verificationCode = str_pad(
            (string) (hexdec(substr(hash('sha256', $this->token), 0, 8)) % 1000000),
            6,
            '0',
            STR_PAD_LEFT
        );
        $resetUrl = url(
            '/auth/password/reset/' .
                $this->token .
                '?email=' .
                urlencode($notifiable->email) .
                '#verification-code=' .
                $verificationCode
        );

        return (new MailMessage())
            ->subject('Reset Password')
            ->line('You are receiving this email because we received a password reset request for your account.')
            ->line('Your 6-digit verification code is: ' . $verificationCode)
            ->action('Reset Password', $resetUrl)
            ->line('If you did not request a password reset, no further action is required.');
    }
}
