<?php

use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('backups', function (Blueprint $table) {
            if (!Schema::hasColumn('backups', 'is_system')) {
                $table->boolean('is_system')->default(false)->after('is_locked');
                $table->index(['server_id', 'is_system'], 'backups_server_id_is_system_index');
            }
        });
    }

    public function down(): void
    {
        Schema::table('backups', function (Blueprint $table) {
            if (Schema::hasColumn('backups', 'is_system')) {
                $table->dropIndex('backups_server_id_is_system_index');
                $table->dropColumn('is_system');
            }
        });
    }
};
