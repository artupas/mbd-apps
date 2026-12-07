<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class SppBill extends Model
{
    protected $fillable = [
        'student_id',
        'year',
        'month',
        'amount',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'year' => 'integer',
            'month' => 'integer',
            'amount' => 'integer',
        ];
    }

    public function student(): BelongsTo
    {
        return $this->belongsTo(Student::class);
    }

    public function allocations(): HasMany
    {
        return $this->hasMany(SppPaymentAllocation::class);
    }

    public function paidAmount(): int
    {
        if ($this->relationLoaded('allocations')) {
            return (int) $this->allocations->sum('amount');
        }

        return (int) $this->allocations()->sum('amount');
    }

    public function remainingAmount(): int
    {
        return max(0, $this->amount - $this->paidAmount());
    }

    public function statusLabel(): string
    {
        $paid = $this->paidAmount();

        if ($paid <= 0) {
            return 'Belum Bayar';
        }

        if ($paid >= $this->amount) {
            return 'Lunas';
        }

        return 'Sebagian';
    }
}
