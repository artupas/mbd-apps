<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class TrainingSession extends Model
{
    protected $fillable = [
        'age_group_id',
        'training_schedule_id',
        'session_date',
        'start_time',
        'end_time',
        'location',
        'status',
        'override_location',
        'notes',
        'updated_by',
    ];

    protected function casts(): array
    {
        return [
            'session_date' => 'date:Y-m-d',
        ];
    }

    public function ageGroup(): BelongsTo
    {
        return $this->belongsTo(AgeGroup::class);
    }

    public function schedule(): BelongsTo
    {
        return $this->belongsTo(TrainingSchedule::class, 'training_schedule_id');
    }

    public function attendance(): HasOne
    {
        return $this->hasOne(Attendance::class);
    }

    public function effectiveLocation(): string
    {
        if ($this->status === 'relocated' && $this->override_location) {
            return $this->override_location;
        }

        return $this->location;
    }
}
