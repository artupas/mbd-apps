<?php

namespace App\Models;

use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Student extends Model
{
    protected $fillable = [
        'full_name',
        'nickname',
        'birth_place',
        'birth_date',
        'address',
        'school_origin',
        'parent_name',
        'parent_phone',
        'registered_at',
    ];

    protected function casts(): array
    {
        return [
            'birth_date' => 'date:Y-m-d',
            'registered_at' => 'date:Y-m-d',
        ];
    }

    public function membershipHistories(): HasMany
    {
        return $this->hasMany(StudentAgeGroupHistory::class)->orderByDesc('start_date')->orderByDesc('id');
    }

    public function currentMembership(): HasOne
    {
        return $this->hasOne(StudentAgeGroupHistory::class)
            ->whereNull('end_date')
            ->latest('start_date');
    }

    public function membershipOnDate(CarbonInterface|string $date): ?StudentAgeGroupHistory
    {
        $dateStr = $date instanceof CarbonInterface ? $date->toDateString() : $date;

        return $this->membershipHistories()
            ->where('start_date', '<=', $dateStr)
            ->where(function ($query) use ($dateStr) {
                $query->whereNull('end_date')
                    ->orWhere('end_date', '>=', $dateStr);
            })
            ->with('ageGroup')
            ->first();
    }

    public function sppBills(): HasMany
    {
        return $this->hasMany(SppBill::class)->orderBy('year')->orderBy('month');
    }

    public function sppPayments(): HasMany
    {
        return $this->hasMany(SppPayment::class)->orderByDesc('payment_date')->orderByDesc('id');
    }
}
