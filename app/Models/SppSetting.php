<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SppSetting extends Model
{
    protected $fillable = [
        'default_monthly_fee',
        'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'default_monthly_fee' => 'integer',
        ];
    }

    public static function currentFee(): int
    {
        return (int) (static::query()->latest('id')->value('default_monthly_fee') ?? 250000);
    }
}
